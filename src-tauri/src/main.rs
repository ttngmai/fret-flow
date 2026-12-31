#![windows_subsystem = "windows"]
mod capture;
mod model;
mod ort;

fn main() {
    tauri::Builder::default()
        .manage(capture::Microphone::default())
        .manage(model::Engine::default())
        .invoke_handler(tauri::generate_handler![
            capture::begin_mic,
            capture::mic_frame,
            capture::end_mic,
            model::basic_pitch,
            save_trace
        ])
        .run(tauri::generate_context!())
        .expect("Triad Lab could not start");
}

#[tauri::command]
fn save_trace(app: tauri::AppHandle, request: tauri::ipc::Request<'_>) -> Result<String, String> {
    use std::{
        fs,
        io::Write,
        time::{SystemTime, UNIX_EPOCH},
    };
    use tauri::Manager;
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Invalid payload".into());
    };
    if bytes.len() > 64 * 1024 * 1024 || !bytes.starts_with(b"PK\x03\x04") {
        return Err("Invalid archive".into());
    }
    let folder = std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|dir| dir.join("Triad-Reports")))
        .filter(|dir| fs::create_dir_all(dir).is_ok())
        .or_else(|| {
            app.path()
                .download_dir()
                .ok()
                .map(|dir| dir.join("Triad-Reports"))
        })
        .ok_or("No output directory")?;
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    let id = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis();
    let path = folder.join(format!("Triad-Trace-{id}.zip"));
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&path)
        .map_err(|e| e.to_string())?;
    if let Err(e) = file.write_all(bytes).and_then(|_| file.sync_all()) {
        drop(file);
        let _ = fs::remove_file(&path);
        return Err(e.to_string());
    }
    Ok(path.to_string_lossy().into_owned())
}
