use std::{
    collections::VecDeque,
    sync::{Arc, Mutex},
    thread,
    time::{Duration, Instant},
};
use windows::{
    core::Result as WinResult,
    Win32::{Media::Audio::*, System::Com::*},
};
type Shared = Arc<Mutex<Session>>;
struct Session {
    id: u32,
    last: Instant,
    raw: bool,
    rate: u32,
    samples: VecDeque<f32>,
    error: Option<String>,
}
#[derive(Default)]
pub struct Microphone(Mutex<Option<Shared>>);

#[tauri::command]
pub fn begin_mic(state: tauri::State<Microphone>, id: u32) {
    let s = Arc::new(Mutex::new(Session {
        id,
        last: Instant::now(),
        raw: true,
        rate: 0,
        samples: VecDeque::new(),
        error: None,
    }));
    *state.0.lock().unwrap() = Some(s.clone());
    thread::spawn(move || unsafe {
        let init = CoInitializeEx(None, COINIT_MULTITHREADED).ok();
        let result = init.and_then(|_| {
            let res = run(&s);
            CoUninitialize();
            res
        });
        if let Err(err) = result {
            s.lock().unwrap().error = Some(err.to_string())
        }
    });
}
#[tauri::command]
pub fn end_mic(state: tauri::State<Microphone>, id: u32) {
    let mut slot = state.0.lock().unwrap();
    if slot.as_ref().is_some_and(|s| s.lock().unwrap().id == id) {
        *slot = None;
    }
}
#[tauri::command]
pub fn mic_frame(state: tauri::State<Microphone>, id: u32) -> Result<tauri::ipc::Response, String> {
    let slot = state.0.lock().unwrap();
    let mut s = slot.as_ref().ok_or("stopped")?.lock().unwrap();
    if s.id != id {
        return Err("stale".into());
    }
    if let Some(error) = &s.error {
        return Err(error.clone());
    }
    s.last = Instant::now();
    let mut bytes = Vec::with_capacity(8 + s.samples.len() * 4);
    bytes.extend_from_slice(&s.rate.to_le_bytes());
    bytes.extend_from_slice(&(s.raw as u32).to_le_bytes());
    for sample in s.samples.drain(..) {
        bytes.extend_from_slice(&sample.to_le_bytes())
    }
    Ok(tauri::ipc::Response::new(bytes))
}

// Keep COM objects and WASAPI buffers on the capture thread. Shared mode never
// takes exclusive control of the default input or alters system settings.
unsafe fn open(
    device: &IMMDevice,
    raw: bool,
) -> WinResult<(IAudioClient2, IAudioCaptureClient, u32, usize, bool)> {
    let client: IAudioClient2 = device.Activate(CLSCTX_ALL, None)?;
    let properties = AudioClientProperties {
        cbSize: std::mem::size_of::<AudioClientProperties>() as u32,
        bIsOffload: false.into(),
        eCategory: AudioCategory_Media,
        Options: if raw {
            AUDCLNT_STREAMOPTIONS_RAW
        } else {
            AUDCLNT_STREAMOPTIONS_NONE
        },
    };
    client.SetClientProperties(&properties)?;
    let fmt = client.GetMixFormat()?;
    let rate = (*fmt).nSamplesPerSec;
    let channels = (*fmt).nChannels as usize;
    let bits = (*fmt).wBitsPerSample;
    let tag = match (*fmt).wFormatTag {
        65534 if (*fmt).cbSize >= 22 => (*fmt.cast::<WAVEFORMATEXTENSIBLE>()).SubFormat.data1,
        t => t as u32,
    };
    let valid = channels > 0
        && (8000..=192000).contains(&rate)
        && matches!((tag, bits), (3, 32) | (1, 16))
        && (*fmt).nBlockAlign as usize == channels * (bits as usize / 8);
    let initialized = if valid {
        client.Initialize(AUDCLNT_SHAREMODE_SHARED, 0, 1_000_000, 0, fmt, None)
    } else {
        Err(windows::core::Error::from(
            windows::Win32::Foundation::E_INVALIDARG,
        ))
    };
    CoTaskMemFree(Some(fmt.cast()));
    initialized?;
    let capture: IAudioCaptureClient = client.GetService()?;
    client.Start()?;
    Ok((client, capture, rate, channels, tag == 3))
}

unsafe fn run(s: &Shared) -> WinResult<()> {
    let devices: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL)?;
    let device = devices.GetDefaultAudioEndpoint(eCapture, eConsole)?;
    let (client, capture, rate, channels, float) = open(&device, true).or_else(|_| {
        s.lock().unwrap().raw = false;
        open(&device, false)
    })?;
    s.lock().unwrap().rate = rate;
    let mut mono = Vec::new();
    let mut last_packet = Instant::now();
    while Arc::strong_count(s) > 1 {
        if s.lock().unwrap().last.elapsed() > Duration::from_secs(3)
            || last_packet.elapsed() > Duration::from_secs(3)
        {
            s.lock().unwrap().error = Some("timeout".into());
            break;
        }
        while capture.GetNextPacketSize()? > 0 {
            let (mut data, mut frames, mut flags) = (std::ptr::null_mut(), 0, 0);
            capture.GetBuffer(&mut data, &mut frames, &mut flags, None, None)?;
            let silent = flags & AUDCLNT_BUFFERFLAGS_SILENT.0 as u32 != 0 || data.is_null();
            mono.clear();
            for i in 0..frames as usize {
                // Read the first channel rather than mixing an array's opposite phases.
                let index = i * channels;
                mono.push(if silent {
                    0.0
                } else if float {
                    data.cast::<f32>().add(index).read_unaligned()
                } else {
                    data.cast::<i16>().add(index).read_unaligned() as f32 / 32768.0
                });
            }
            capture.ReleaseBuffer(frames)?;
            last_packet = Instant::now();
            let mut buf = s.lock().unwrap();
            buf.samples.extend(mono.iter().copied());
            let excess = buf.samples.len().saturating_sub(rate as usize / 4);
            buf.samples.drain(..excess);
        }
        thread::sleep(Duration::from_millis(6));
    }
    client.Stop()
}
