#define ACS1_PIN 34
#define ACS2_PIN 35

const int SAMPLES = 500;

float zero1 = 0;
float zero2 = 0;

float readVoltage(int pin) {
  long total = 0;

  for (int i = 0; i < SAMPLES; i++) {
    total += analogRead(pin);
    delayMicroseconds(200);
  }

  float adc = (float)total / SAMPLES;

  return (adc / 4095.0) * 3.3;
}

void setup() {

  Serial.begin(115200);

  delay(2000);

  analogReadResolution(12);

  pinMode(ACS1_PIN, INPUT);
  pinMode(ACS2_PIN, INPUT);

  Serial.println();
  Serial.println("=================================");
  Serial.println("      ACS712 DUAL SENSOR TEST");
  Serial.println("=================================");
  Serial.println();

  Serial.println("Make sure NO CURRENT is flowing.");
  Serial.println("Calibrating in 3 seconds...");

  delay(3000);

  zero1 = readVoltage(ACS1_PIN);
  zero2 = readVoltage(ACS2_PIN);

  Serial.println();
  Serial.print("Sensor 1 zero voltage: ");
  Serial.print(zero1, 3);
  Serial.println(" V");

  Serial.print("Sensor 2 zero voltage: ");
  Serial.print(zero2, 3);
  Serial.println(" V");

  Serial.println();
  Serial.println("Starting readings...");
}

void loop() {

  float voltage1 = readVoltage(ACS1_PIN);
  float voltage2 = readVoltage(ACS2_PIN);

  // ACS712-20A sensitivity = 100mV/A
  float current1 = (voltage1 - zero1) / 0.100;
  float current2 = (voltage2 - zero2) / 0.100;

  Serial.println();
  Serial.println("---------------------------------");

  Serial.print("PORT 1");
  Serial.print(" | Voltage: ");
  Serial.print(voltage1, 3);
  Serial.print(" V");
  Serial.print(" | Current: ");
  Serial.print(current1, 3);
  Serial.println(" A");

  Serial.print("PORT 2");
  Serial.print(" | Voltage: ");
  Serial.print(voltage2, 3);
  Serial.print(" V");
  Serial.print(" | Current: ");
  Serial.print(current2, 3);
  Serial.println(" A");

  delay(1000);
}