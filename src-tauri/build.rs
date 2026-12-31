fn main() {
    println!("cargo:rerun-if-changed=ort/bridge.c");
    println!("cargo:rerun-if-changed=ort/onnxruntime_c_api.h");
    println!("cargo:rerun-if-changed=model/nmp.onnx");
    cc::Build::new().file("ort/bridge.c").compile("bp_ort");
    tauri_build::build()
}
