use std::{
    ffi::{c_char, c_void, CStr},
    ptr::NonNull,
};
const MODEL: &[u8] = include_bytes!("../model/nmp.onnx");
extern "C" {
    fn bp_open(data: *const u8, len: usize, error: *mut c_char, cap: usize) -> *mut c_void;
    fn bp_close(p: *mut c_void);
    fn bp_infer(p: *mut c_void, x: *mut f32, y: *mut f32, error: *mut c_char, cap: usize) -> i32;
    fn bp_version(p: *mut c_void) -> *const c_char;
}
pub struct Session(NonNull<c_void>);
// Only an exclusive &mut Session is used to run inference. An ORT CPU
// session may move between blocking worker threads without COM affinity.
unsafe impl Send for Session {}
impl Drop for Session {
    fn drop(&mut self) {
        unsafe { bp_close(self.0.as_ptr()) }
    }
}
impl Session {
    pub fn new() -> Result<Self, String> {
        let mut err = [0; 512];
        let handle = unsafe { bp_open(MODEL.as_ptr(), MODEL.len(), err.as_mut_ptr(), err.len()) };
        NonNull::new(handle).map(Self).ok_or_else(|| {
            unsafe { CStr::from_ptr(err.as_ptr()) }
                .to_string_lossy()
                .into_owned()
        })
    }
    pub fn version(&self) -> String {
        unsafe { CStr::from_ptr(bp_version(self.0.as_ptr())) }
            .to_string_lossy()
            .into_owned()
    }
    pub fn run(&mut self, pcm: &mut [f32]) -> Result<Vec<f32>, String> {
        if pcm.len() != 43844 || !pcm.iter().all(|v| v.is_finite()) {
            return Err("Invalid Basic Pitch PCM".into());
        }
        let mut out = vec![0f32; 172 * 88];
        let mut err = [0; 512];
        let ok = unsafe {
            bp_infer(
                self.0.as_ptr(),
                pcm.as_mut_ptr(),
                out.as_mut_ptr(),
                err.as_mut_ptr(),
                err.len(),
            )
        };
        if ok == 0 {
            return Err(unsafe { CStr::from_ptr(err.as_ptr()) }
                .to_string_lossy()
                .into_owned());
        }
        if !out.iter().all(|v| v.is_finite()) {
            return Err("Invalid Basic Pitch output".into());
        }
        Ok(out)
    }
}
