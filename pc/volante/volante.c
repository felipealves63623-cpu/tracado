/* volante.exe — ponte entre o jogo (Electron) e o volante via DirectInput, com force feedback.
   Fala por linhas de texto:
   saída (stdout):
     {"t":"dev","nome":"...","ff":1}     volante encontrado (ff=1 se tem force feedback)
     {"t":"nodev"}                         nenhum controle de jogo ligado (tenta de novo a cada 2 s)
     {"t":"ff","ok":1}                     efeitos criados (ok=0 e err=código se falhou)
     {"t":"s","a":[x,y,z,rx,ry,rz,s0,s1],"b":"hex de 128 botões","p":pov}   estado, -10000..10000
   entrada (stdin):
     F cf mola amort vib freq   força constante -1..1, mola 0..1, amortecedor 0..1, vibração 0..1, freq em Hz
     G ganho                    ganho geral 0..1
     Q                          sair (fechar a entrada também encerra)
   Compilar (Linux, MinGW):  x86_64-w64-mingw32-gcc -O2 -s -o volante.exe volante.c -ldinput8 -ldxguid -lole32 -luser32 -lwinmm -static */
#define DIRECTINPUT_VERSION 0x0800
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <mmsystem.h>
#include <dinput.h>
#include <stdio.h>
#include <string.h>
#include <stdlib.h>

static LPDIRECTINPUT8A di = NULL;
static LPDIRECTINPUTDEVICE8A dev = NULL;
static LPDIRECTINPUTEFFECT eCF = NULL, eSpring = NULL, eDamper = NULL, eSine = NULL;
static HWND janela = NULL;
static GUID achado;
static int temAchado = 0, temFF = 0;
static char nomeDev[MAX_PATH];

/* comandos vindos do jogo (thread de leitura -> laço principal) */
static CRITICAL_SECTION cs;
static volatile int sair = 0, sujo = 0, ganhoSujo = 0;
static double cmdCF = 0, cmdMola = 0, cmdAmort = 0, cmdVib = 0, cmdFreq = 30, cmdGanho = 1;

static void linha(const char *s) { fputs(s, stdout); fputc('\n', stdout); fflush(stdout); }

static BOOL CALLBACK enumDev(LPCDIDEVICEINSTANCEA inst, LPVOID ctx) {
  (void)ctx; achado = inst->guidInstance; temAchado = 1;
  strncpy(nomeDev, inst->tszProductName, sizeof(nomeDev) - 1); nomeDev[sizeof(nomeDev) - 1] = 0;
  return DIENUM_STOP;
}

static BOOL CALLBACK enumEixo(LPCDIDEVICEOBJECTINSTANCEA obj, LPVOID ctx) {
  LPDIRECTINPUTDEVICE8A d = (LPDIRECTINPUTDEVICE8A)ctx;
  DIPROPRANGE r; memset(&r, 0, sizeof r);
  r.diph.dwSize = sizeof(DIPROPRANGE); r.diph.dwHeaderSize = sizeof(DIPROPHEADER);
  r.diph.dwHow = DIPH_BYID; r.diph.dwObj = obj->dwType; r.lMin = -10000; r.lMax = 10000;
  IDirectInputDevice8_SetProperty(d, DIPROP_RANGE, &r.diph);
  return DIENUM_CONTINUE;
}

static void soltar(void) {
  LPDIRECTINPUTEFFECT *ef[] = {&eCF, &eSpring, &eDamper, &eSine};
  for (int i = 0; i < 4; i++) if (*ef[i]) { IDirectInputEffect_Stop(*ef[i]); IDirectInputEffect_Release(*ef[i]); *ef[i] = NULL; }
  if (dev) { IDirectInputDevice8_Unacquire(dev); IDirectInputDevice8_Release(dev); dev = NULL; }
}

static void propDword(REFGUID p, DWORD v) {
  DIPROPDWORD d; memset(&d, 0, sizeof d);
  d.diph.dwSize = sizeof(DIPROPDWORD); d.diph.dwHeaderSize = sizeof(DIPROPHEADER); d.diph.dwHow = DIPH_DEVICE; d.diph.dwObj = 0; d.dwData = v;
  IDirectInputDevice8_SetProperty(dev, p, &d.diph);
}

/* parâmetros comuns dos efeitos: eixo X (direção do volante), duração infinita */
static DWORD eixos[1] = {DIJOFS_X};
static LONG direcao[1] = {0};
static void baseEfeito(DIEFFECT *e, DWORD tam, void *tipo) {
  memset(e, 0, sizeof *e);
  e->dwSize = sizeof(DIEFFECT); e->dwFlags = DIEFF_CARTESIAN | DIEFF_OBJECTOFFSETS;
  e->dwDuration = INFINITE; e->dwGain = DI_FFNOMINALMAX; e->dwTriggerButton = DIEB_NOTRIGGER;
  e->cAxes = 1; e->rgdwAxes = eixos; e->rglDirection = direcao;
  e->cbTypeSpecificParams = tam; e->lpvTypeSpecificParams = tipo;
}

static HRESULT criaEfeito(REFGUID g, DWORD tam, void *tipo, LPDIRECTINPUTEFFECT *out) {
  DIEFFECT e; baseEfeito(&e, tam, tipo);
  HRESULT hr = IDirectInputDevice8_CreateEffect(dev, g, &e, out, NULL);
  if (SUCCEEDED(hr)) IDirectInputEffect_Start(*out, 1, 0);
  return hr;
}

static int abrir(void) {
  temAchado = 0;
  IDirectInput8_EnumDevices(di, DI8DEVCLASS_GAMECTRL, enumDev, NULL, DIEDFL_ATTACHEDONLY | DIEDFL_FORCEFEEDBACK);
  temFF = temAchado;
  if (!temAchado) IDirectInput8_EnumDevices(di, DI8DEVCLASS_GAMECTRL, enumDev, NULL, DIEDFL_ATTACHEDONLY);
  if (!temAchado) return 0;
  if (FAILED(IDirectInput8_CreateDevice(di, &achado, &dev, NULL))) { dev = NULL; return 0; }
  IDirectInputDevice8_SetDataFormat(dev, &c_dfDIJoystick2);
  /* force feedback exige acesso exclusivo; em segundo plano para funcionar com a janela do jogo em foco */
  if (FAILED(IDirectInputDevice8_SetCooperativeLevel(dev, janela, (temFF ? DISCL_EXCLUSIVE : DISCL_NONEXCLUSIVE) | DISCL_BACKGROUND)))
    IDirectInputDevice8_SetCooperativeLevel(dev, janela, DISCL_NONEXCLUSIVE | DISCL_BACKGROUND), temFF = 0;
  IDirectInputDevice8_EnumObjects(dev, enumEixo, dev, DIDFT_AXIS);
  if (temFF) { propDword(DIPROP_AUTOCENTER, DIPROPAUTOCENTER_OFF); propDword(DIPROP_FFGAIN, (DWORD)(cmdGanho * 10000)); }
  IDirectInputDevice8_Acquire(dev);

  char buf[MAX_PATH + 64], nome[MAX_PATH]; int k = 0;
  for (const char *c = nomeDev; *c && k < MAX_PATH - 2; c++) if (*c != '"' && *c != '\\' && (unsigned char)*c >= 32) nome[k++] = *c;
  nome[k] = 0;
  snprintf(buf, sizeof buf, "{\"t\":\"dev\",\"nome\":\"%s\",\"ff\":%d}", nome, temFF); linha(buf);

  if (temFF) {
    DICONSTANTFORCE cf = {0}; DICONDITION mola, amort; DIPERIODIC sen;
    memset(&mola, 0, sizeof mola); mola.dwPositiveSaturation = mola.dwNegativeSaturation = 10000;
    amort = mola; memset(&sen, 0, sizeof sen); sen.dwPeriod = 33000;
    HRESULT h1 = criaEfeito(&GUID_ConstantForce, sizeof cf, &cf, &eCF);
    HRESULT h2 = criaEfeito(&GUID_Spring, sizeof mola, &mola, &eSpring);
    HRESULT h3 = criaEfeito(&GUID_Damper, sizeof amort, &amort, &eDamper);
    HRESULT h4 = criaEfeito(&GUID_Sine, sizeof sen, &sen, &eSine);
    snprintf(buf, sizeof buf, "{\"t\":\"ff\",\"ok\":%d,\"err\":\"%08lx %08lx %08lx %08lx\"}", SUCCEEDED(h1), (unsigned long)h1, (unsigned long)h2, (unsigned long)h3, (unsigned long)h4);
    linha(buf);
  }
  sujo = 1;
  return 1;
}

static LONG lim(double v, double a, double b) { return (LONG)(v < a ? a : v > b ? b : v); }

static void aplicaForcas(void) {
  double cf, mola, amort, vib, freq;
  EnterCriticalSection(&cs); cf = cmdCF; mola = cmdMola; amort = cmdAmort; vib = cmdVib; freq = cmdFreq; sujo = 0; LeaveCriticalSection(&cs);
  DIEFFECT e;
  if (eCF) { DICONSTANTFORCE c; c.lMagnitude = lim(cf * 10000, -10000, 10000); baseEfeito(&e, sizeof c, &c); IDirectInputEffect_SetParameters(eCF, &e, DIEP_TYPESPECIFICPARAMS); }
  if (eSpring) { DICONDITION c; memset(&c, 0, sizeof c); c.lPositiveCoefficient = c.lNegativeCoefficient = lim(mola * 10000, 0, 10000); c.dwPositiveSaturation = c.dwNegativeSaturation = 10000;
    baseEfeito(&e, sizeof c, &c); IDirectInputEffect_SetParameters(eSpring, &e, DIEP_TYPESPECIFICPARAMS); }
  if (eDamper) { DICONDITION c; memset(&c, 0, sizeof c); c.lPositiveCoefficient = c.lNegativeCoefficient = lim(amort * 10000, 0, 10000); c.dwPositiveSaturation = c.dwNegativeSaturation = 10000;
    baseEfeito(&e, sizeof c, &c); IDirectInputEffect_SetParameters(eDamper, &e, DIEP_TYPESPECIFICPARAMS); }
  if (eSine) { DIPERIODIC p; memset(&p, 0, sizeof p); p.dwMagnitude = (DWORD)lim(vib * 10000, 0, 10000); p.dwPeriod = (DWORD)(1e6 / (freq < 2 ? 2 : freq > 200 ? 200 : freq));
    baseEfeito(&e, sizeof p, &p); IDirectInputEffect_SetParameters(eSine, &e, DIEP_TYPESPECIFICPARAMS); }
}

static DWORD WINAPI leitor(LPVOID x) {
  (void)x; char s[256];
  while (fgets(s, sizeof s, stdin)) {
    double a, b, c, d, f;
    if (s[0] == 'F' && sscanf(s + 1, "%lf %lf %lf %lf %lf", &a, &b, &c, &d, &f) == 5) {
      EnterCriticalSection(&cs); cmdCF = a; cmdMola = b; cmdAmort = c; cmdVib = d; cmdFreq = f; sujo = 1; LeaveCriticalSection(&cs);
    } else if (s[0] == 'G' && sscanf(s + 1, "%lf", &a) == 1) {
      EnterCriticalSection(&cs); cmdGanho = a < 0 ? 0 : a > 1 ? 1 : a; ganhoSujo = 1; LeaveCriticalSection(&cs);
    } else if (s[0] == 'Q') break;
  }
  sair = 1; return 0;
}

static LRESULT CALLBACK proc(HWND h, UINT m, WPARAM w, LPARAM l) { return DefWindowProcA(h, m, w, l); }

int main(void) {
  setvbuf(stdout, NULL, _IOFBF, 1 << 14);
  InitializeCriticalSection(&cs);
  timeBeginPeriod(1);
  WNDCLASSA wc; memset(&wc, 0, sizeof wc); wc.lpfnWndProc = proc; wc.hInstance = GetModuleHandleA(NULL); wc.lpszClassName = "VolantePQP";
  RegisterClassA(&wc);
  janela = CreateWindowExA(0, wc.lpszClassName, "Volante", WS_OVERLAPPEDWINDOW, 0, 0, 1, 1, NULL, NULL, wc.hInstance, NULL);
  if (FAILED(DirectInput8Create(GetModuleHandleA(NULL), DIRECTINPUT_VERSION, &IID_IDirectInput8A, (void **)&di, NULL))) { linha("{\"t\":\"erro\",\"msg\":\"DirectInput8Create falhou\"}"); return 1; }
  CreateThread(NULL, 0, leitor, NULL, 0, NULL);

  DIJOYSTATE2 js, ant; memset(&ant, 0, sizeof ant);
  DWORD ultimoEnvio = 0, ultimaBusca = 0; int avisouSem = 0;
  char buf[512];
  while (!sair) {
    MSG msg; while (PeekMessageA(&msg, NULL, 0, 0, PM_REMOVE)) { TranslateMessage(&msg); DispatchMessageA(&msg); }
    DWORD agora = timeGetTime();
    if (!dev) {
      if (agora - ultimaBusca > 2000 || ultimaBusca == 0) {
        ultimaBusca = agora;
        if (!abrir()) { if (!avisouSem) { linha("{\"t\":\"nodev\"}"); avisouSem = 1; } }
        else avisouSem = 0;
      }
      Sleep(20); continue;
    }
    if (ganhoSujo && temFF) { ganhoSujo = 0; propDword(DIPROP_FFGAIN, (DWORD)(cmdGanho * 10000)); }
    if (sujo && temFF) aplicaForcas();
    HRESULT hr = IDirectInputDevice8_Poll(dev);
    if (FAILED(hr)) { hr = IDirectInputDevice8_Acquire(dev); if (hr == DIERR_INPUTLOST || hr == DIERR_UNPLUGGED) { soltar(); linha("{\"t\":\"nodev\"}"); avisouSem = 1; continue; } }
    memset(&js, 0, sizeof js);
    hr = IDirectInputDevice8_GetDeviceState(dev, sizeof js, &js);
    if (FAILED(hr)) {
      if (hr == DIERR_INPUTLOST || hr == DIERR_NOTACQUIRED) IDirectInputDevice8_Acquire(dev);
      else { soltar(); linha("{\"t\":\"nodev\"}"); avisouSem = 1; }
      Sleep(4); continue;
    }
    if (memcmp(&js, &ant, sizeof js) != 0 || agora - ultimoEnvio > 100) {
      ant = js; ultimoEnvio = agora;
      char bits[33]; for (int i = 0; i < 16; i++) { unsigned v = 0; for (int j = 0; j < 8; j++) if (js.rgbButtons[i * 8 + j] & 0x80) v |= 1u << j; snprintf(bits + i * 2, 3, "%02x", v); }
      long pov = (LOWORD(js.rgdwPOV[0]) == 0xFFFF) ? -1 : (long)js.rgdwPOV[0];
      snprintf(buf, sizeof buf, "{\"t\":\"s\",\"a\":[%ld,%ld,%ld,%ld,%ld,%ld,%ld,%ld],\"b\":\"%s\",\"p\":%ld}",
               js.lX, js.lY, js.lZ, js.lRx, js.lRy, js.lRz, js.rglSlider[0], js.rglSlider[1], bits, pov);
      linha(buf);
    }
    Sleep(4);
  }
  soltar();
  if (di) IDirectInput8_Release(di);
  timeEndPeriod(1);
  return 0;
}
