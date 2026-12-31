#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stdio.h>
// MinGW headers can omit this MSVC static-analysis annotation.
#if defined(__MINGW32__) && !defined(_Frees_ptr_opt_)
#define _Frees_ptr_opt_
#endif
#include "onnxruntime_c_api.h"

// Rust owns this handle. Only load the Windows system copy, never a DLL
// from the current working directory or the executable's directory.
typedef struct {
    HMODULE module;
    const OrtApi *api;
    const OrtApiBase *base;
    OrtEnv *env;
    OrtSession *session;
    OrtMemoryInfo *memory;
} BpOrt;

void bp_close(BpOrt *p) {
    if (!p) return;
    if (p->session) p->api->ReleaseSession(p->session);
    if (p->memory) p->api->ReleaseMemoryInfo(p->memory);
    if (p->env) p->api->ReleaseEnv(p->env);
    if (p->module) FreeLibrary(p->module);
    free(p);
}

static int failed(const OrtApi *api, OrtStatus *status, char *error, size_t cap) {
    if (!status) return 0;
    snprintf(error,cap,"%s",api->GetErrorMessage(status));
    api->ReleaseStatus(status);
    return 1;
}

const char *bp_version(BpOrt *p) { return p->base->GetVersionString(); }

BpOrt *bp_open(const unsigned char *model, size_t len, char *error, size_t cap) {
    BpOrt *p = (BpOrt *)calloc(1,sizeof(BpOrt));
    if (!p) { snprintf(error,cap,"Out of memory"); return NULL; }
    OrtSessionOptions *opts = NULL;
    p->module = LoadLibraryExW(L"onnxruntime.dll",NULL,LOAD_LIBRARY_SEARCH_SYSTEM32);
    if (!p->module) { snprintf(error,cap,"onnxruntime.dll unavailable (%lu)",GetLastError()); goto fail; }
    typedef const OrtApiBase *(ORT_API_CALL *GetBase)(void);
    GetBase get = (GetBase)(void *)GetProcAddress(p->module,"OrtGetApiBase");
    if (!get || !(p->base=get())) { snprintf(error,cap,"OrtGetApiBase unavailable"); goto fail; }
    // The v14 ABI contains all used functions. Newer DLLs retain this table.
    const OrtApi *a = p->api = p->base->GetApi(14);
    if (!a) { snprintf(error,cap,"ONNX Runtime API 14 unavailable"); goto fail; }
    if (failed(a,a->CreateEnv(ORT_LOGGING_LEVEL_ERROR,"TriadLab",&p->env),error,cap) ||
        failed(a,a->CreateSessionOptions(&opts),error,cap) ||
        failed(a,a->SetIntraOpNumThreads(opts,2),error,cap) ||
        failed(a,a->SetInterOpNumThreads(opts,1),error,cap) ||
        failed(a,a->SetSessionGraphOptimizationLevel(opts,ORT_ENABLE_ALL),error,cap) ||
        failed(a,a->CreateCpuMemoryInfo(OrtArenaAllocator,OrtMemTypeDefault,&p->memory),error,cap) ||
        failed(a,a->CreateSessionFromArray(p->env,model,len,opts,&p->session),error,cap)) goto fail;
    a->ReleaseSessionOptions(opts);
    return p;
fail:
    if (opts) p->api->ReleaseSessionOptions(opts);
    bp_close(p);
    return NULL;
}

// The Rust caller provides exclusive, correctly sized buffers through Run.
int bp_infer(BpOrt *p, float *input, float *output, char *error, size_t cap) {
    const OrtApi *a=p->api;
    const int64_t in_shape[]={1,43844,1}, out_shape[]={1,172,88};
    const char *in_names[]={"serving_default_input_2:0"};
    const char *out_names[]={"StatefulPartitionedCall:1"};
    OrtValue *x=NULL,*y=NULL;
    int ok=0;
    if (failed(a,a->CreateTensorWithDataAsOrtValue(p->memory,input,43844*sizeof(float),in_shape,3,
            ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT,&x),error,cap) ||
        failed(a,a->CreateTensorWithDataAsOrtValue(p->memory,output,172*88*sizeof(float),out_shape,3,
            ONNX_TENSOR_ELEMENT_DATA_TYPE_FLOAT,&y),error,cap)) goto done;
    const OrtValue *inputs[]={x};
    ok=!failed(a,a->Run(p->session,NULL,in_names,inputs,1,out_names,1,&y),error,cap);
done:
    if (x) a->ReleaseValue(x);
    if (y) a->ReleaseValue(y);
    return ok;
}
