use crate::ort::Session;
use std::sync::{Arc, Mutex};

#[derive(Default)]
pub struct Engine(Arc<Mutex<Option<Session>>>);

#[tauri::command]
pub async fn basic_pitch(
    request: tauri::ipc::Request<'_>,
    engine: tauri::State<'_, Engine>,
) -> Result<(Vec<f32>, String), String> {
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected PCM".into());
    };
    if bytes.len() != 43844 * 4 {
        return Err("Invalid sample count".into());
    }
    let mut samples = bytes
        .chunks_exact(4)
        .map(|x| f32::from_le_bytes(x.try_into().unwrap()))
        .collect::<Vec<_>>();
    let state = Arc::clone(&engine.0);
    tauri::async_runtime::spawn_blocking(move || {
        let mut slot = state.lock().map_err(|_| "Model lock failed".to_string())?;
        if slot.is_none() {
            *slot = Some(Session::new()?);
        }
        let session = slot.as_mut().ok_or("Missing session")?;
        let notes = session.run(&mut samples)?;
        let scores = (40..=88)
            .map(|m| (68..92).map(|t| notes[t * 88 + m - 21]).sum::<f32>() / 24.)
            .collect();
        Ok((scores, session.version()))
    })
    .await
    .map_err(|e| e.to_string())?
}
