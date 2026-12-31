# Triad Lab Windows x64

## 1.21 오선보와 코드 진행

Windows x64 ZIP을 한 폴더에 모두 풀고 Triad-Lab-1.21.exe를 실행하세요. WebView2Loader.dll을 같은 폴더에 두세요. Microsoft Edge WebView2 Runtime이 필요합니다.

다이아토닉 연결(2단계)과 코드 진행(3단계)에서 오선보를 볼 수 있습니다. 기타의 관례에 따라 실제 소리보다 한 옥타브 높게 적었고, 조표는 선택한 장조를 따릅니다. 세로로 쌓인 세 음은 현재 운지의 실제 음역과 전위를 나타냅니다. 코드의 빗금 뒤는 베이스 음입니다. 리듬과 음 길이를 지정하지 않는 연습용 표기입니다.

- 가이드에서 코드 카드나 오선 위의 음표 위치를 누르면 지판도 이동합니다.
- 상성부, 중성부, 하성부를 각각 강조해 한 줄을 따라갑니다. 연결선을 끄면 음표만 남습니다. 실전에서는 현재 문제가 자동으로 강조됩니다. 암기할 때는 오선보 접기를 사용하세요.
- 코드 진행에서 I–IV–V–I, I–V–vi–IV, ii–V–I, I–vi–ii–V, ii–V–I–vi, vi–ii–V–I를 선택하거나, 직접 구성에서 2~8개 도수를 지정합니다. 장조의 다이아토닉 3화음으로 연습합니다.
- 첫 코드의 전위와 베이스 프렛을 바꿔 같은 진행을 비교합니다. 처음과 끝의 도수가 같으면 처음 운지로 돌아오며, 다르면 선택한 마지막 화음에서 끝납니다. 가이드의 한 경로를 기준으로 채점합니다.
- C장조 ii–V–I에서 시작 전위를 바꿔 가며 먼저 1번 줄만 연주한 다음 세 음을 함께 연주해 보세요. 설정을 바꾸면 현재 회차가 초기화됩니다.

오선보 기호는 Bravura 글꼴을 사용합니다. 라이선스는 앱의 오선보 읽기에서 확인할 수 있습니다.

## 1.20 다이아토닉 연결


1. 상단의 다이아토닉 연결을 선택합니다. 장조, 진행, 줄 세트, 시작 전위와 베이스 프렛, 프렛 구간을 지정합니다. 설정 변경 시 진행 중인 회차가 초기화됩니다.
2. 가이드에서 코드 카드를 누르거나 화살표로 이동합니다. 점선 원이 직전 위치, 채운 원이 현재 위치입니다. 줄마다 음이름과 코드 안에서의 역할, 이동 프렛 수를 확인합니다. 줄의 순서는 높은 음부터입니다.
3. C장조 기본 설정에서 순차 상행으로 연습한 뒤 3도 상행으로 바꿔 보세요. C → Em에서는 1번 줄 G와 2번 줄 E를 유지하고 3번 줄 C만 B로 내립니다. 상행과 하행은 근음이 진행하는 방향입니다. 성부는 각각 올라가거나 내려갈 수 있습니다.
4. 처음부터 실전 채점을 누릅니다. 프렛을 클릭하거나 마이크를 켜고 굵은 줄부터 한 줄씩 연주합니다. 스트로크 시 지정된 세 줄만 연주합니다. 전위와 베이스 프렛으로 제시한 가이드 운지가 목표입니다. 스트로크는 음높이 조합을 비교하므로 실제 손가락이나 줄 위치까지 구별하지 못합니다.
5. 정답은 자동으로 넘어갑니다. Space로 바로 넘기거나 오답과 정답 보기 후 같은 코드를 재시도할 수 있습니다. 분석 모드에서는 자동 진행이 꺼집니다. 마지막에 첫 시도 정답 수, 정답 보기 횟수, 각 코드의 성공 시도 시간과 재시도 횟수를 확인합니다. 회차 결과는 화면에서만 표시하며 기존 랜덤 퀴즈 통계에는 반영하지 않습니다.

같은 세 줄에서 성부가 교차하지 않는 밀집형 3화음만 사용합니다. 일곱 화음을 거쳐 처음 운지로 돌아오는 전체 경로에서 세 줄의 절대 이동량 합을 최소화합니다. 동점이면 이동량 제곱합, 시작 위치와의 거리 합 순으로 비교합니다. 매 전환이 최단이거나 모든 공통음을 유지한다는 뜻은 아닙니다. 한 가지 경로를 제시하며 다른 음악적 해법은 채점 대상에 포함하지 않습니다.

Triad Lab.exe를 더블클릭해 실행합니다. 실행에는 Microsoft Edge WebView2 Runtime이 필요합니다. 앱의 화면과 폰트는 실행 파일에 포함되어 있습니다.

랜덤 퀴즈에서 세 줄을 입력하거나 정답 보기를 누르면 현재 Windows 사용자의 앱 전용 WebView2 로컬 저장소에 기록됩니다. 앱 식별자는 com.triadlab.guitartrainer입니다. 기존 웹 버전과 동기화하지 않습니다. 앱 데이터나 WebView2 사용자 데이터를 지우면 기록이 사라질 수 있습니다.

## 소스 빌드

Node.js 22.13 이상, Rust MSVC x64, Visual Studio C++ 빌드 도구 및 Windows SDK가 필요합니다. 아래 명령은 PowerShell 기준입니다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
cargo build --manifest-path src-tauri/Cargo.toml --locked --release
```

src-tauri/target/release/triad-lab.exe를 단독으로 복사해 실행합니다. 실행 파일 이름은 변경할 수 있습니다.


## 1.11 사용법
스트로크 모드에서는 세 줄을 함께 울리고 잠시 유지합니다. 최근 8개 분석 구간에서 주파수가 안정적인 음을 골라 순간 잡음을 걸러냅니다.


랜덤 퀴즈에서 강조된 각 줄의 프렛을 선택합니다. 마이크로 풀기를 누르면 기존 선택이 초기화됩니다. 한 줄씩 모드에서는 표준 튜닝에서 6→5→4, 5→4→3, 4→3→2, 3→2→1 중 선택된 순서로 한 번에 한 줄씩 튕깁니다. 음이 인식되면 앞 음을 멈추고 다음 줄을 연주합니다. 마이크는 음높이를 감지하므로 실제로 어느 줄을 튕겼는지는 구분할 수 없습니다. 소리는 기기에서만 분석하고 저장하지 않습니다. 한 번 시작한 마이크는 다음 문제에서도 연결을 유지합니다. 정답이면 안내가 2초 동안 표시된 뒤 다음 문제로 이동합니다. 조건이 하나뿐이면 같은 문제를 다시 엽니다. 모든 오답 화면은 Space를 누르거나 다음 문제 버튼을 클릭할 때까지 유지됩니다. 결과를 표시하는 동안에는 탄현을 무시합니다. 입력한 프렛은 항상 큰 줄 번호부터 표시합니다. 마이크를 끄고 지판으로 푼 오답이나 직접 정답 보기를 누른 경우에는 수동으로 넘어갑니다. 다음 문제의 줄 안내가 나타난 뒤 연주하세요. 결과 화면에서도 마이크 중지를 누를 수 있습니다.

세 번째 줄 입력을 완료하면 정답은 잡음, 오답은 못 잡음으로 기록됩니다. 정답 보기는 즉시 못 잡음으로 기록합니다. 평균 소요 시간은 성공한 문제의 표시부터 세 번째 입력까지 측정합니다. 이전 버전의 두 성공 평가는 직접 입력 오답을 제외하고 잡음으로 집계합니다.

입력이 잡히지 않으면 마이크로 풀기를 누르고 입력 레벨을 확인하세요. 입력 없음이 계속되면 기타용 직접 입력과 기본 마이크를 비교하고 음소거와 입력 볼륨을 확인합니다. 표시된 감지음이 자꾸 바뀐다면 기타를 마이크에 가까이 대고 주변 소리를 줄입니다. 한 줄씩 모드에서는 앞 음을 멈추고 다음 줄을 튕기세요. 입력 장치를 바꾸면 해당 문제의 마이크 입력이 초기화됩니다.

## 스트로크

랜덤 퀴즈의 마이크 연주 방식에서 스트로크를 선택하고 마이크로 풀기를 누릅니다. 다른 줄을 뮤트하고 지정된 세 줄만 위나 아래로 한 번 쓸어 0.5초 이상 함께 울려 주세요. 음이 분리되지 않으면 소리를 끊었다가 다시 연주하세요.

지판 위 실시간 감지 목록에는 현재 음 이름과 옥타브가 표시됩니다. 하늘색 점선은 해당 음을 낼 수 있는 위치이며, 같은 음이 여러 곳에 나타날 수 있습니다. 세 음을 선택한 줄에 배치할 수 있을 때 하늘색 원으로 추정 운지를 표시합니다. 약한 공명음과 순간 잡음을 줄이기 위해 최근 여러 분석 결과를 함께 확인합니다.

겹쳐 울리는 세 음의 실제 높이를 비교합니다. 감지한 세 음이 같은 옥타브와 전위의 유효한 폼에 해당하면 정답으로 처리합니다. 서로 같은 음높이를 내는 다른 줄 조합은 구별할 수 없으므로 정답은 해당 음높이의 대표 폼으로, 오답은 연습 구간에서 가능한 추정 위치로 표시합니다. 세 음을 안정적으로 찾지 못하거나 해당 구간의 세 줄에 배치할 수 없으면 채점하지 않습니다. 스트로크의 시간은 세 음이 감지되어 채점될 때까지입니다.

## Windows 입력 경로

기타용 직접 입력은 Windows의 기본 입력 장치를 WASAPI 공유 모드로 엽니다. 원음 모드로 열리면 Windows 원음 · RAW, 실패 후 일반 모드로 열리면 Windows 일반 입력이 표시됩니다. 기본 마이크 또는 개별 장치를 선택하면 WebView2의 입력을 이용합니다. 마이크로 풀기를 눌렀을 때만 입력을 시작합니다. 마이크 중지, 랜덤 퀴즈 화면 이탈 또는 앱 종료 시 닫습니다. 분석용 샘플은 메모리에서만 처리합니다.

입력 레벨은 기타용 필터를 거치기 전 신호입니다. 목소리만 레벨이 오르고 기타에는 반응하지 않으면 Windows의 입력 장치 및 제조사 앱에서 음성 강조, AI 잡음 제거 등 동작 여부를 확인합니다. 앱은 시스템 설정을 변경하지 않습니다.




## 지판과 단축키

구성음 바꾸기에서 점선 원은 원래 Major 위치이며 화살표는 비교 코드로 이동할 방향입니다. 오답 시 민트색 원은 정답, 빨간 ×는 잘못 입력한 위치, ✓는 맞게 입력한 위치입니다. 입력한 프렛에서 이동 거리의 합이 가장 작은 정답 폼을 먼저 표시합니다. 폼을 바꿔 다른 정답과 비교할 수도 있습니다.

입력 중 Backspace로 현재 문제의 선택을 모두 지웁니다. 결과 화면에서는 Space로 다음 문제를 시작할 수 있습니다. 자동 진행 중에도 기다리지 않고 넘길 수 있습니다.

## 랜덤 퀴즈 복수 선택

루트, 코드 종류, 줄 세트, 전위 메뉴에서 항목을 여러 개 체크할 수 있습니다. 체크할 때마다 출제 범위가 바뀌며 완료를 누르면 메뉴가 닫힙니다. 선택을 모두 해제하거나 전체를 누르면 해당 조건을 제한하지 않습니다. 예를 들어 코드 종류에서 Major와 Minor, 줄 세트에서 1·2·3과 2·3·4를 선택하면 0~15프렛에서 총 144개 조합이 남습니다. 다른 화면에 다녀와도 선택은 유지되며 앱을 다시 실행할 때는 전체로 돌아갑니다.

마이크는 한 번의 탄현을 입력한 후 음량이 새로 올라오는 시점을 확인합니다. 앞 음을 멈추고 다음 줄을 또렷하게 튕기면 잔향에 의한 오인식을 줄일 수 있습니다.




## 1.12

- Single-string mode compares fractional-period waveform errors at the YIN candidate and its lower octave before accepting a note.
- Strum and live display group strong octaves with weaker fundamentals using tuning and harmonic support. No target answer or fret hint enters either detector.
- Run npm.cmd test for synthetic regression coverage including D-string F3/F4 and F major. For manual verification, select strings 2/3/4 in the 0-15 range. Pick string 4 first. Test frets 3 and 15 in separate attempts, muting between attempts. In strum mode try frets 3, 2, 1 on strings 4, 3, 2.
- A pure second harmonic without measurable fundamental or odd partials is ambiguous. The microphone estimates pitches and cannot identify the physical string.

## 1.13

The strum detector checks partials through 3.1 kHz. The fundamental range is unchanged. A quiet peak needs supporting partials to pass the lower level gate. Isolated weak resonance can be discounted when three other voices have stronger evidence. Neither the requested chord nor fret positions affect this process.

tests/resonance.test.ts uses synthetic signals with six triads, six relative levels and three sample rates. It includes G4 competing with E4 and F#4 competing with E5. These are stress tests, not recordings or real-world accuracy estimates.

## 1.14 오인식 분석 모드

퀴즈에서 오인식 분석 모드를 켜고 마이크로 연주합니다. 모드는 기본적으로 꺼져 있으며 켜진 동안 정답 자동 넘김이 중지됩니다. 채점되면 입력이 멈춥니다. 미채점이라면 연주 직후 분석 자료 저장을 누르세요. dialog를 열면 인식이 일시 정지되며, 미채점 상태에서 닫으면 새 녹음 구간이 시작됩니다. 다음 문제로 이동하거나 마이크를 끄기 전에 저장하세요. 연주 방식이나 장치를 바꾸면 임시 기록이 초기화됩니다.

실제 연주한 프렛과 메모는 선택 사항입니다. 0은 개방현, 뮤트는 x, 모름은 null입니다. ZIP 저장 시 실행 파일 옆 Triad-Reports에 생성하며 폴더를 생성할 수 없으면 다운로드 폴더 아래 Triad-Reports를 시도합니다. 저장 경로가 화면에 표시됩니다. 웹 개발 모드는 브라우저 다운로드를 사용합니다. 자동 업로드는 없습니다. 공유 전 주변 대화와 입력 장치명 포함 여부를 확인하세요.

- input.wav — 필터 적용 전 모노 PCM16, 최근 최대 6초. 브라우저 입력에서 누락된 구간은 무음이며 missingSamples에 개수가 기록됩니다.
- report.json — 문제, 채점, 프렛, 메모, 장치명, 입력/분석 샘플레이트, 구간별 detected 및 accepted MIDI, 실측 주파수 후보 peaks, RMS. 단음 level은 RMS, 스트로크 peak level은 FFT 크기입니다. 프렛 위치는 선택한 줄 세트 기준이며 실제 현을 측정하지 않습니다.
- analysis.f32 — 분석에 사용한 필터 적용 후 Float32 LE 파형. 각 구간의 offset, length 단위는 샘플입니다. endSample은 WAV 기준입니다. truncated가 true이면 앞 구간의 추적 상태가 없어 재실행 초반에 결과가 달라질 수 있습니다.

### 재분석

Node.js 22.13 이상에서 ZIP을 별도 폴더에 풀고 소스 루트에서 실행합니다.

```powershell
node --experimental-strip-types replay.mjs "C:\경로\Triad-Trace-압축해제폴더"
```

differences는 저장된 검출음 또는 확정음과 재실행 결과가 달라진 구간 수입니다. 실제 연주와의 차이는 actual 항목과 비교합니다.

## 1.15 스트로크 저음 판정

기본음이 약한 경우 강한 두 번째 배음과 세 번째, 네 번째, 다섯 번째 배음의 관계를 확인해 낮은 음을 추적합니다. 해당 음의 옥타브가 새 분석 구간에서 배음으로 확인되면 과거 구간에 남은 그 옥타브를 채점 후보에서 제외합니다. 문제나 실제 운지 메모를 참조하지 않습니다. tests/bass.test.ts에는 합성 신호만 사용합니다.

## 1.16 스트로크 판정 엔진

Windows 앱의 퀴즈에서 스트로크를 선택하면 DSP, Hybrid(기본값), AI를 전환할 수 있습니다. 한 줄씩 연주할 때와 지판의 실시간 표시는 기존 DSP를 사용합니다. AI 창은 필터를 통과한 340ms를 22,050Hz로 변환하고 앞뒤에 무음을 채운 43,844개 샘플입니다. Basic Pitch의 note 출력 중 24프레임 평균을 사용합니다. 원본 Python 패키지의 MIDI 변환 절차는 사용하지 않습니다.

- DSP는 1.15의 동작을 유지합니다.
- Hybrid는 DSP가 검출한 세 음을 기본으로 사용합니다. 한 옥타브 아래의 기본음과 배음이 실제 파형에 있고 AI도 지지하면 낮은 음을 복원합니다. DSP가 두 음만 검출한 경우 AI가 두 차례 연속 동일한 세 음을 강하게 지지할 때만 누락음을 보완합니다.
- AI 모드는 모델이 같은 세 음을 두 차례 연속 명확하게 제시할 때 채점합니다. 감지 신뢰도가 부족하면 대기합니다. 추론 오류 또는 1.8초 시간 초과 시 해당 문제는 DSP로 전환하고 화면에 알립니다.
- 실행 파일에 Spotify Basic Pitch의 ONNX 모델과 라이선스를 포함합니다. 별도의 Python 설치, 다운로드, 외부 음원 전송이 없습니다. Windows ML이 필요합니다. 웹 개발 모드는 DSP만 제공합니다.
- 오인식 분석 ZIP의 report.json에서 question.engine, comparisons를 확인하세요. dsp는 분석 시점의 확정값, scores는 MIDI 40~88의 평균 활성도 배열, ai는 명확한 세 음, final은 채점에 전달한 음, ms는 앱에서 관찰한 AI 응답 시간, endSample은 응답 시점의 입력 위치입니다. frames의 accepted 및 replay.mjs는 기존 DSP를 재현합니다.
- 검증용 합성 신호와 실제 연주 녹음은 구분해서 평가하세요. 악기 음색, 입력 레벨, 줄 뮤트와 배음 분포에 따라 결과가 달라질 수 있습니다.

### Third-party model

Spotify Basic Pitch, Copyright 2022 Spotify AB. Apache License 2.0.
Unmodified model from https://github.com/spotify/basic-pitch/blob/main/basic_pitch/saved_models/icassp_2022/nmp.onnx
Git blob c30e5f9438e798604b7177aa26be1fe64482f767
SHA-256 2c3c1d144bfa61ad236e92e169c13535c880469a12a047d4e73451f2c059a0ec
License included in src-tauri/model/LICENSE.txt and the app's engine panel.

## 1.17 Rust + ONNX Runtime

이 버전부터 Windows ML을 거치지 않습니다. Rust가 추론 세션과 입출력 버퍼를 관리하고, src-tauri/ort/bridge.c가 Microsoft ONNX Runtime의 공식 C API를 호출합니다. 모델은 실행 파일에 포함되어 있으며 별도 Python 설치나 네트워크 연결이 필요하지 않습니다. 추론은 CPU로 실행됩니다.

- Windows x64 시스템 폴더의 onnxruntime.dll만 사용합니다. 실행 파일 옆의 DLL은 불러오지 않습니다. 런타임 자체는 배포물에 포함하지 않습니다. OrtGetApiBase 및 C API 14 지원이 필요합니다. 이 PC에서는 1.17.1로 검증했습니다.
- 첫 추론 때 메모리에서 모델을 열고, 이후 요청은 세션을 재사용합니다. Tauri 작업 스레드에서 순차 실행하며 앱 종료 시 세션을 반환합니다.
- AI 응답 표시와 분석 ZIP의 comparisons[].runtime에서 런타임 버전을 확인할 수 있습니다. 응답 시간은 추론 요청부터 결과 수신까지 측정하며 마이크 대기 시간은 제외합니다. 로드 실패나 시간 초과 시 해당 문제의 채점은 DSP로 전환됩니다.
- 1.16의 모델, 프레임 전처리, 판정 규칙을 유지했습니다. Windows ML 관련 설치 안내는 이전 버전에만 적용됩니다.
- 공식 헤더 출처 https://github.com/microsoft/onnxruntime/blob/v1.17.3/include/onnxruntime/core/session/onnxruntime_c_api.h
- 헤더의 Git blob SHA는 64095a31ac2b842d2066661b50aba240431338b7 입니다. Microsoft MIT 라이선스는 src-tauri/ort/LICENSE.txt에 포함됩니다.

## 1.18 · 소음 차단과 오답 지판

마이크 입력 장치 옆에서 소음 차단을 선택합니다. 앱을 새로 실행하면 기본으로 시작합니다. 기본은 주변 음량 대비 상승폭과 지속 시간, 배음을 확인합니다. 스트로크의 경우 기본은 두 음 이상, 강하게는 세 음 이상의 배음을 확인합니다. 강하게는 작은 기타 소리도 놓칠 수 있습니다. 끄기는 1.17의 판정 경로를 사용합니다. 감지 후보는 계속 표시되며 차단된 구간은 채점에 쓰지 않습니다. 퀴즈 오답 지판은 이동 화살표를 생략하고 입력 위치와 정답을 표시합니다.

분석 ZIP의 report.json에 question.noise를 기록합니다. 압축을 푼 폴더에 대해 node --experimental-strip-types replay.mjs 폴더경로 normal 로 DSP를 재현할 수 있습니다. 마지막 인자 normal, strong, off를 생략하면 기록된 설정을 사용합니다. 1.17 이전 기록과 1.17 기록은 off로 간주합니다. 녹음 앞부분이 잘린 경우 배경 소음 추정값이나 프레임 이력이 달라질 수 있습니다.

## 1.19 · 한 줄씩 연주할 때 잔향 억제

저음 줄부터 한 번씩 차례로 튕기세요. 앞줄이 울리는 동안 다음 줄을 튕겨도 됩니다. 같은 음을 반복하거나 옥타브 관계의 음을 연속해서 칠 때는 앞 음을 잠시 뮤트하면 구분하기 쉽습니다. 동시에 여러 줄을 치려면 스트로크를 선택하세요.

Windows 직접 입력, 기본 마이크와 분석 재생에서 singleListener를 사용합니다. 직전 탄현의 실측 주기만큼 지연한 파형을 빼고 남은 신호에서 음높이와 음량 변화를 확인합니다. 새 음의 배음 일부도 함께 약해질 수 있어 배음은 원본 프레임에서 확인합니다. 정답 음은 검출에 사용하지 않습니다. 입력 초기화와 새 문제에서는 잔향 이력을 초기화합니다. tests/single.test.ts에서 소음 차단 설정별 동작, 잔향만 남은 경우, 약한 다음 음, 뮤트 후 재탄현 등을 합성 입력으로 검증합니다.
