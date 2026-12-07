export interface CodeAppendix {
  id: 'A' | 'B';
  label: string;
  title: string;
  filename: string;
  language: 'cpp' | 'python';
  languageLabel: string;
  description: string;
  code: string;
}

/**
 * Apéndice A — Firmware corregido para ATmega328P (Arduino Uno / Nano) + L298N.
 * Correcciones implementadas respecto al borrador inicial:
 *  1) Base de tiempo determinista de 2,0 kHz (Ts = 500 µs) mediante micros() + prescaler ADC 32 (sin delayMicroseconds).
 *  2) Intérprete serial por búfer de línea no bloqueante (elimina Serial.parseFloat() que bloqueaba 1.000 ms).
 *  3) Inicialización de errorPrevX/Y en setup() y actualización durante el corte térmico (elimina golpe derivativo).
 *  4) Velocidad angular de rotación exacta ω = 2,5 rad/s (Δθ = 2,5 * 0,0005 rad/ciclo).
 *  5) Nota de alimentación segura: +5 V del L298N exclusivamente al pin 5V (nunca VIN) y desconectado al usar USB.
 */
export const ATMEGA328P_FIRMWARE_CODE = `/* =====================================================================
 * Controlador PID Discreto con Ganancia Programada (Gain Scheduling)
 * Planta: Levitador Magnético 2D (Placa HCNT-SIM-E-B-V1.1 + L298N + 4PDT)
 * MCU: ATmega328P (Arduino Uno/Nano, 16 MHz) - PWM Ultrasónico 31,37 kHz
 * Autores: E. Moncada, A. Malaver & D. Almeida — Escuela de Ingeniería Mecánica, UCV
 * NOTA ELÉCTRICA: Conectar +5V del L298N SOLO al pin 5V (NUNCA a VIN)
 *                 y desconectar dicho puente cuando el USB esté conectado.
 * ===================================================================== */
#include <Arduino.h>
#include <math.h>
#include <stdlib.h>

#if !defined(__AVR_ATmega328P__) && !defined(__AVR_ATmega328__)
  #error "Placa incorrecta: seleccione Arduino Uno o Arduino Nano (ATmega328P) en Herramientas > Placa."
#endif

const uint8_t PIN_HALL_X = A0, PIN_HALL_Y = A1;
const uint8_t PIN_X_POS  = 9,  PIN_X_NEG  = 10; // Timer 1 (31,37 kHz)
const uint8_t PIN_Y_POS  = 3,  PIN_Y_NEG  = 11; // Timer 2 (31,37 kHz)

const unsigned long TS_US = 500UL;   // Periodo de muestreo exacto: 500 us (2,0 kHz)
const float TS_S = 0.0005f;          // Ts en segundos
const float OMEGA_GIRO = 2.5f;       // Velocidad angular de cuadratura (rad/s)

// Ganancias en cuentas PWM / cuentas ADC (ver equivalencia SI en Sección 2.5)
float Kp_base = 2.20f, Ki_base = 0.015f, Kd_base = 12.50f;
float kp_mult_cap = 1.65f, kd_mult_cap = 1.75f;
float ampGiro = 0.0f, angGiro = 0.0f; // Amplitud de cuadratura (0 = sin giro; p. ej. 15)

int centroX = 512, centroY = 512;
float errPrevX = 0.0f, intX = 0.0f, errPrevY = 0.0f, intY = 0.0f;
unsigned long tEstable = 0, tTelemetria = 0, tUltimoCicloUs = 0;
bool esferaEstable = false;

// Búfer serial no bloqueante por línea (evita tiempos muertos de 1.000 ms en el lazo PID)
char cmdBuf[20];
uint8_t cmdIdx = 0;

void calibrarCentro() {
  long sx = 0, sy = 0;
  for (int i = 0; i < 100; i++) {
    sx += analogRead(PIN_HALL_X);
    sy += analogRead(PIN_HALL_Y);
    delay(8); // Ventana total de 800 ms sin esfera presente
  }
  centroX = (int)(sx / 100L);
  centroY = (int)(sy / 100L);
  intX = 0.0f;
  intY = 0.0f;
  errPrevX = (float)(centroX - analogRead(PIN_HALL_X));
  errPrevY = (float)(centroY - analogRead(PIN_HALL_Y));
}

inline void excitarBobina(uint8_t pPos, uint8_t pNeg, int pwm) {
  int val = constrain(pwm, -255, 255);
  if (val > 0) {
    analogWrite(pPos, val);
    analogWrite(pNeg, 0);
  } else {
    analogWrite(pPos, 0);
    analogWrite(pNeg, -val);
  }
}

void procesarComandoSerial(const char* linea) {
  if (linea[0] == '\\0') return;
  char cmd = linea[0];
  float val = atof(&linea[1]);
  if (cmd == 'p' && val >= 0.0f) Kp_base = val;
  else if (cmd == 'd' && val >= 0.0f) Kd_base = val;
  else if (cmd == 'i' && val >= 0.0f) Ki_base = val;
  else if (cmd == 'g' && val >= 0.0f && val <= 45.0f) ampGiro = val;
  else if (cmd == 'c') calibrarCentro();
}

void atenderSerialNoBloqueante() {
  while (Serial.available() > 0) {
    char ch = (char)Serial.read();
    if (ch == '\\n' || ch == '\\r') {
      if (cmdIdx > 0) {
        cmdBuf[cmdIdx] = '\\0';
        procesarComandoSerial(cmdBuf);
        cmdIdx = 0;
      }
    } else if (cmdIdx < sizeof(cmdBuf) - 1) {
      cmdBuf[cmdIdx++] = ch;
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_X_POS, OUTPUT); pinMode(PIN_X_NEG, OUTPUT);
  pinMode(PIN_Y_POS, OUTPUT); pinMode(PIN_Y_NEG, OUTPUT);

  // PWM ultrasónico a 31,37 kHz en Timer 1 (D9, D10) y Timer 2 (D3, D11)
  // Timer 0 (millis/micros) permanece inalterado
  TCCR1B = (TCCR1B & 0xF8) | 0x01;
  TCCR2B = (TCCR2B & 0xF8) | 0x01;

  // Prescaler ADC = 32 (500 kHz -> ~26 us/lectura) para garantizar Ts = 500 us
  ADCSRA = (ADCSRA & 0xF8) | 0x05;

  delay(400);
  calibrarCentro();
  tUltimoCicloUs = micros();
}

void loop() {
  atenderSerialNoBloqueante();

  unsigned long ahoraUs = micros();
  if (ahoraUs - tUltimoCicloUs < TS_US) return;
  tUltimoCicloUs = ahoraUs;

  float errX = (float)(centroX - analogRead(PIN_HALL_X));
  float errY = (float)(centroY - analogRead(PIN_HALL_Y));
  float dist = sqrtf(errX * errX + errY * errY);

  // Región 1: Corte térmico de seguridad (esfera ausente o fuera de cuenca)
  if (dist > 340.0f) {
    excitarBobina(PIN_X_POS, PIN_X_NEG, 0);
    excitarBobina(PIN_Y_POS, PIN_Y_NEG, 0);
    intX = 0.0f; intY = 0.0f;
    errPrevX = errX; errPrevY = errY; // Evita golpe derivativo al reingresar
    esferaEstable = false;
    tEstable = millis();
    return;
  }

  // Máquina de estados con histéresis temporal de 400 ms (umbral 28 cuentas ADC)
  if (dist < 28.0f) {
    if (millis() - tEstable > 400UL) esferaEstable = true;
  } else {
    tEstable = millis();
    esferaEstable = false;
  }

  // Programación de ganancias: Región 2 (Captura, Ki = 0) vs Región 3 (Estacionaria)
  float kp = esferaEstable ? Kp_base : (Kp_base * kp_mult_cap);
  float kd = esferaEstable ? Kd_base : (Kd_base * kd_mult_cap);
  float ki = esferaEstable ? Ki_base : 0.0f;

  // Integración condicional con saturación anti-windup (±220 cuentas)
  if (esferaEstable) {
    intX = constrain(intX + errX, -220.0f, 220.0f);
    intY = constrain(intY + errY, -220.0f, 220.0f);
  } else {
    intX = 0.0f;
    intY = 0.0f;
  }

  float uX = (kp * errX) + (ki * intX) + (kd * (errX - errPrevX));
  float uY = (kp * errY) + (ki * intY) + (kd * (errY - errPrevY));
  errPrevX = errX;
  errPrevY = errY;

  // Excitación senoidal en cuadratura para rotación axial controlada (ω = 2,5 rad/s)
  if (esferaEstable && ampGiro > 0.5f) {
    angGiro += OMEGA_GIRO * TS_S;
    if (angGiro >= TWO_PI) angGiro -= TWO_PI;
    uX += ampGiro * sinf(angGiro);
    uY += ampGiro * cosf(angGiro);
  }

  excitarBobina(PIN_X_POS, PIN_X_NEG, (int)uX);
  excitarBobina(PIN_Y_POS, PIN_Y_NEG, (int)uY);

  // Telemetría para Arduino Serial Plotter a ~33 Hz (cada 30 ms)
  if (millis() - tTelemetria >= 30UL) {
    tTelemetria = millis();
    Serial.print("ErrX:");  Serial.print(errX, 1);
    Serial.print(",ErrY:"); Serial.print(errY, 1);
    Serial.print(",PWMx:"); Serial.println(constrain((int)uX, -255, 255));
  }
}`;

/**
 * Script de verificación numérica RK4 (reproduce Tabla 2 y Figura 5 del manuscrito).
 */
export const PYTHON_RK4_VERIFICATION_CODE = `"""
Verificación numérica RK4 (Ts = 0,50 ms) del Levitador Magnético 2D
Reproduce el análisis de polos (Sección 3.1), Figura 5 y Tabla 2 del manuscrito.
Autores: E. Moncada & A. Malaver — UCV (2026)
"""
import math
import numpy as np

# Parámetros físicos de la planta (Sección 2.5, Sistema Internacional)
m   = 0.250   # Masa esfera levitante (kg)
kx  = 18.0    # Rigidez radial desestabilizadora de Earnshaw (N/m)
ki  = 2.20    # Ganancia fuerza-corriente del par de bobinas (N/A)
c   = 0.08    # Amortiguamiento viscoso equivalente (N·s/m)
i_max = 1.50  # Saturación de corriente del driver L298N (A)
Ts  = 0.0005  # Periodo de muestreo discreto (s) -> 2,0 kHz

# Polos exactos en lazo abierto: m*s^2 + c*s - kx = 0
polos_la = np.roots([m, c, -kx])
print(f"Polos lazo abierto (exactos): s1 = {polos_la[0]:+.2f} rad/s, s2 = {polos_la[1]:+.2f} rad/s")

# Polos en lazo cerrado
polos_pd  = np.roots([m, c + ki * 0.85, ki * 22.0 - kx])
polos_cap = np.roots([m, c + ki * 2.80, ki * 48.0 - kx])
polos_est = np.roots([m, c + ki * 2.20, ki * 32.0 - kx, ki * 40.0])
print("Polos PD fijo     :", np.round(polos_pd, 2))
print("Polos GS Captura  :", np.round(polos_cap, 2))
print("Polos GS Estac.   :", np.round(polos_est, 2))

def simular(modo="gs", t_fin=1.50, t_pert=0.15, x0=0.006):
    n = int(t_fin / Ts)
    t_arr = np.zeros(n)
    x_arr = np.zeros(n)
    i_arr = np.zeros(n)
    x, v = 0.0, 0.0
    int_e, err_prev = 0.0, 0.0
    t_en_banda = 0.0
    en_estacionaria = False

    def deriv(state, u_i):
        sx, sv = state
        acc = (kx * sx + ki * u_i - c * sv) / m
        return sv, acc

    for k in range(n):
        t = k * Ts
        if k == int(t_pert / Ts):
            x = x0
            err_prev = -x0
        err = -x  # r(t) = 0

        if modo == "pd":
            kp, ki_g, kd = 22.0, 0.0, 0.85
            int_e = 0.0
        else:
            if abs(err) < 0.0012:
                t_en_banda += Ts
                if t_en_banda >= 0.12:
                    en_estacionaria = True
            else:
                t_en_banda = 0.0
                en_estacionaria = False
            if en_estacionaria:
                kp, ki_g, kd = 32.0, 40.0, 2.20
                int_e = float(np.clip(int_e + err * Ts, -0.025, 0.025))
            else:
                kp, ki_g, kd = 48.0, 0.0, 2.80
                int_e = 0.0

        de = (err - err_prev) / Ts
        u_i = float(np.clip(kp * err + ki_g * int_e + kd * de, -i_max, i_max))
        err_prev = err

        # Integración Runge-Kutta de cuarto orden (RK4)
        k1x, k1v = deriv((x, v), u_i)
        k2x, k2v = deriv((x + 0.5 * Ts * k1x, v + 0.5 * Ts * k1v), u_i)
        k3x, k3v = deriv((x + 0.5 * Ts * k2x, v + 0.5 * Ts * k2v), u_i)
        k4x, k4v = deriv((x + Ts * k3x, v + Ts * k3v), u_i)
        x += (Ts / 6.0) * (k1x + 2.0 * k2x + 2.0 * k3x + k4x)
        v += (Ts / 6.0) * (k1v + 2.0 * k2v + 2.0 * k3v + k4v)

        t_arr[k], x_arr[k], i_arr[k] = t, x * 1000.0, u_i

    mask = t_arr >= t_pert
    mp_pct = (abs(np.min(x_arr[mask])) / (x0 * 1000.0)) * 100.0
    iae = float(np.trapezoid(np.abs(x_arr[mask]), t_arr[mask]))
    i_pico = float(np.max(np.abs(i_arr[mask])))
    i_rms = float(np.sqrt(np.mean(i_arr[mask] ** 2)))
    return t_arr, x_arr, i_arr, mp_pct, iae, i_pico, i_rms

for nombre in ("pd", "gs"):
    _, _, _, mp, iae, ipk, irms = simular(nombre)
    print(f"[{nombre.upper()}] Mp={mp:.1f}%, IAE={iae:.2f} mm·s, I_pico={ipk:.2f} A, I_rms={irms:.3f} A")`;

export const CODE_APPENDICES: CodeAppendix[] = [
  {
    id: 'A',
    label: 'Apéndice A',
    title: 'Firmware corregido en C++ para ATmega328P (Arduino Uno/Nano + L298N + 4PDT)',
    filename: 'firmware_levitador_atmega328p.ino',
    language: 'cpp',
    languageLabel: 'C++ / Arduino IDE (ATmega328P)',
    description:
      'Implementa el lazo PID discreto determinista a 2,0 kHz (Ts = 500 µs con micros() y prescaler ADC = 32), PWM ultrasónico a 31,37 kHz en Timer 1 y Timer 2 sin alterar Timer 0, programación de ganancias en tres regiones sin golpe derivativo, excitación en cuadratura exacta (ω = 2,5 rad/s), intérprete serial no bloqueante y telemetría Serial Plotter a 33 Hz.',
    code: ATMEGA328P_FIRMWARE_CODE,
  },
  {
    id: 'B',
    label: 'Script RK4 (Verificación)',
    title: 'Verificador numérico RK4 (Ts = 0,50 ms) de estabilidad y respuesta transitoria (Tabla 2 / Figura 5)',
    filename: 'verificacion_rk4_levitador.py',
    language: 'python',
    languageLabel: 'Python 3 (NumPy / RK4)',
    description:
      'Resuelve la dinámica linealizada (Ec. 2) con m = 0,250 kg, k_x = 18,0 N/m, k_i = 2,20 N/A y c = 0,08 N·s/m, calcula los polos exactos en lazo abierto (+8,33 y −8,65 rad/s) y lazo cerrado, y contrasta el controlador PD de ganancia fija frente al PID con ganancia programada ante x₀ = 6,0 mm.',
    code: PYTHON_RK4_VERIFICATION_CODE,
  },
];
