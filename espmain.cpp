#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <SPI.h>
#include <MFRC522.h>
#include <math.h>

// =====================================================
// ACS712 CURRENT SENSOR PINS
// =====================================================

#define ACS1_PIN 34
#define ACS2_PIN 35

const int SAMPLES = 500;

// ACS712-20A = 100mV/A
const float ACS_SENSITIVITY = 0.100;

// Current above this = physically being used
const float CURRENT_THRESHOLD = 0.08;


// =====================================================
// RFID
// =====================================================

#define RFID_SS_PIN 5
#define RFID_RST_PIN 22


// =====================================================
// RELAYS
// =====================================================

#define RELAY_PORT1 26
#define RELAY_PORT2 27


// =====================================================
// WIFI
// =====================================================

const char* ssid = "SaN";
const char* password = "88888888";


// =====================================================
// STATION INFORMATION
// =====================================================

const char* stationId =
  "68bfe3cb4939f7e3e2820c77";

const char* stationName =
  "Kormangala";


// =====================================================
// BACKEND URLS
// =====================================================

const char* stationUpdateUrl =
  "http://10.78.27.140:3000/maps/update-stations";

const char* reservationUrl =
  "http://10.78.27.140:3000/reservation/esp?stationId=68bfe3cb4939f7e3e2820c77";


// =====================================================
// TIMING
// =====================================================

const unsigned long SENSOR_INTERVAL =
  1000;

const unsigned long SERVER_INTERVAL =
  5000;

const unsigned long RESERVATION_INTERVAL =
  5000;

const unsigned long DEBUG_INTERVAL =
  5000;


// =====================================================
// ACS712 VARIABLES
// =====================================================

float zero1 = 0.0;
float zero2 = 0.0;

float voltage1 = 0.0;
float voltage2 = 0.0;

float current1 = 0.0;
float current2 = 0.0;


// =====================================================
// PHYSICAL PORT USAGE
// =====================================================

bool port1Used = false;
bool port2Used = false;


// =====================================================
// RESERVATION STATE
// =====================================================

bool port1Reserved = false;
bool port2Reserved = false;

bool port1Unlocked = false;
bool port2Unlocked = false;

String port1ReservedUser = "";
String port2ReservedUser = "";


// =====================================================
// TIMERS
// =====================================================

unsigned long lastSensorRead = 0;
unsigned long lastServerUpdate = 0;
unsigned long lastReservationCheck = 0;
unsigned long lastDebugGet = 0;


// =====================================================
// RFID OBJECT
// =====================================================

MFRC522 rfid(
  RFID_SS_PIN,
  RFID_RST_PIN
);


// =====================================================
// READ ACS712 VOLTAGE
// =====================================================

float readVoltage(int pin) {

  long total = 0;

  for (int i = 0; i < SAMPLES; i++) {

    total += analogRead(pin);

    delayMicroseconds(200);
  }

  float adc =
    (float)total / SAMPLES;

  return (adc / 4095.0) * 3.3;
}


// =====================================================
// CALIBRATE ACS712
// =====================================================

void calibrateSensors() {

  Serial.println();
  Serial.println("================================");
  Serial.println("ACS712 CALIBRATION");
  Serial.println("================================");

  Serial.println(
    "Make sure no current is flowing."
  );

  Serial.println(
    "Calibration starts in 3 seconds..."
  );

  delay(3000);

  zero1 =
    readVoltage(ACS1_PIN);

  zero2 =
    readVoltage(ACS2_PIN);

  Serial.print(
    "Port 1 zero voltage: "
  );

  Serial.print(
    zero1,
    4
  );

  Serial.println(" V");

  Serial.print(
    "Port 2 zero voltage: "
  );

  Serial.print(
    zero2,
    4
  );

  Serial.println(" V");

  Serial.println(
    "Calibration complete."
  );

  Serial.println("================================");
}


// =====================================================
// READ ACS712 + DETERMINE PHYSICAL USAGE
// =====================================================

void readSensors() {

  voltage1 =
    readVoltage(ACS1_PIN);

  voltage2 =
    readVoltage(ACS2_PIN);

  current1 =
    fabs(
      (voltage1 - zero1) /
      ACS_SENSITIVITY
    );

  current2 =
    fabs(
      (voltage2 - zero2) /
      ACS_SENSITIVITY
    );

  // Physical usage ONLY.
  // Reservation does NOT affect this value.

  port1Used =
    current1 >= CURRENT_THRESHOLD;

  port2Used =
    current2 >= CURRENT_THRESHOLD;

  Serial.println();
  Serial.println("--------------------------------");
  Serial.println("ACS712 STATUS");

  Serial.print("PORT 1 | V = ");
  Serial.print(voltage1, 4);
  Serial.print(" V | I = ");
  Serial.print(current1, 4);
  Serial.print(" A | THRESHOLD = ");
  Serial.print(CURRENT_THRESHOLD, 3);
  Serial.print(" A | ");

  Serial.println(
    port1Used
      ? "USED"
      : "UNUSED"
  );

  Serial.print("PORT 2 | V = ");
  Serial.print(voltage2, 4);
  Serial.print(" V | I = ");
  Serial.print(current2, 4);
  Serial.print(" A | THRESHOLD = ");
  Serial.print(CURRENT_THRESHOLD, 3);
  Serial.print(" A | ");

  Serial.println(
    port2Used
      ? "USED"
      : "UNUSED"
  );

  Serial.println("--------------------------------");
}


// =====================================================
// SET RELAY
//
// HIGH = OPEN / CONDUCTING
// LOW  = CLOSED / LOCKED
// =====================================================

void setRelay(
  int relayPin,
  bool conducting
) {

  digitalWrite(
    relayPin,
    conducting
      ? HIGH
      : LOW
  );
}


// =====================================================
// PRINT RELAY STATE
// =====================================================

void printRelayState() {

  Serial.println();
  Serial.println("--------------------------------");
  Serial.println("RELAY STATE");

  Serial.print("PORT 1: ");

  if (port1Reserved) {

    if (port1Unlocked) {

      Serial.println(
        "HIGH -> OPEN / UNLOCKED"
      );

    } else {

      Serial.println(
        "LOW -> CLOSED / LOCKED"
      );
    }

  } else {

    Serial.println(
      "HIGH -> OPEN / AVAILABLE"
    );
  }


  Serial.print("PORT 2: ");

  if (port2Reserved) {

    if (port2Unlocked) {

      Serial.println(
        "HIGH -> OPEN / UNLOCKED"
      );

    } else {

      Serial.println(
        "LOW -> CLOSED / LOCKED"
      );
    }

  } else {

    Serial.println(
      "HIGH -> OPEN / AVAILABLE"
    );
  }

  Serial.println("--------------------------------");
}


// =====================================================
// UPDATE RELAYS FROM RESERVATION STATE
// =====================================================

void updateRelays() {

  Serial.println();
  Serial.println("================================");
  Serial.println("UPDATING RELAYS FROM RESERVATION");
  Serial.println("================================");


  // ===================================================
  // PORT 1
  // ===================================================

  if (port1Reserved) {

    Serial.println(
      "PORT 1: RESERVATION EXISTS"
    );

    if (port1Unlocked) {

      setRelay(
        RELAY_PORT1,
        true
      );

      Serial.println(
        "PORT 1 RELAY: HIGH -> UNLOCKED"
      );

    } else {

      setRelay(
        RELAY_PORT1,
        false
      );

      Serial.println(
        "PORT 1 RELAY: LOW -> LOCKED"
      );
    }

  } else {

    setRelay(
      RELAY_PORT1,
      true
    );

    port1Unlocked = false;

    Serial.println(
      "PORT 1: NO RESERVATION"
    );

    Serial.println(
      "PORT 1 RELAY: HIGH -> OPEN"
    );
  }


  // ===================================================
  // PORT 2
  // ===================================================

  if (port2Reserved) {

    Serial.println(
      "PORT 2: RESERVATION EXISTS"
    );

    if (port2Unlocked) {

      setRelay(
        RELAY_PORT2,
        true
      );

      Serial.println(
        "PORT 2 RELAY: HIGH -> UNLOCKED"
      );

    } else {

      setRelay(
        RELAY_PORT2,
        false
      );

      Serial.println(
        "PORT 2 RELAY: LOW -> LOCKED"
      );
    }

  } else {

    setRelay(
      RELAY_PORT2,
      true
    );

    port2Unlocked = false;

    Serial.println(
      "PORT 2: NO RESERVATION"
    );

    Serial.println(
      "PORT 2 RELAY: HIGH -> OPEN"
    );
  }


  printRelayState();

  Serial.println("================================");
}


// =====================================================
// PRINT RESERVATION STATUS
// =====================================================

void printReservationStatus() {

  Serial.println();
  Serial.println("================================");
  Serial.println("RESERVATION STATUS");
  Serial.println("================================");

  Serial.print("PORT 1 | type1 | ");

  if (port1Reserved) {

    Serial.println("RESERVED");

    Serial.print("  User ID: ");
    Serial.println(
      port1ReservedUser
    );

    Serial.print("  Access: ");

    Serial.println(
      port1Unlocked
        ? "UNLOCKED"
        : "LOCKED"
    );

  } else {

    Serial.println(
      "AVAILABLE"
    );
  }


  Serial.println(
    "--------------------------------"
  );


  Serial.print("PORT 2 | type2 | ");

  if (port2Reserved) {

    Serial.println("RESERVED");

    Serial.print("  User ID: ");
    Serial.println(
      port2ReservedUser
    );

    Serial.print("  Access: ");

    Serial.println(
      port2Unlocked
        ? "UNLOCKED"
        : "LOCKED"
    );

  } else {

    Serial.println(
      "AVAILABLE"
    );
  }


  Serial.println(
    "================================"
  );
}


// =====================================================
// CHECK RESERVATIONS
// =====================================================

void checkReservations() {

  if (
    WiFi.status() != WL_CONNECTED
  ) {

    Serial.println(
      "Reservation: WiFi disconnected"
    );

    return;
  }


  HTTPClient http;

  http.begin(
    reservationUrl
  );

  http.addHeader(
    "Content-Type",
    "application/json"
  );


  int responseCode =
    http.GET();


  if (responseCode <= 0) {

    Serial.print(
      "Reservation request failed: "
    );

    Serial.println(
      http.errorToString(
        responseCode
      )
    );

    http.end();

    return;
  }


  String response =
    http.getString();


  Serial.println();
  Serial.println("================================");
  Serial.println("RESERVATION SERVER RESPONSE");
  Serial.println("================================");

  Serial.print("HTTP: ");
  Serial.println(
    responseCode
  );

  Serial.println(
    response
  );


  StaticJsonDocument<4096> doc;

  DeserializationError error =
    deserializeJson(
      doc,
      response
    );


  if (error) {

    Serial.print(
      "Reservation JSON error: "
    );

    Serial.println(
      error.c_str()
    );

    http.end();

    return;
  }


  // ===================================================
  // SAVE OLD STATE
  // ===================================================

  bool oldPort1Reserved =
    port1Reserved;

  bool oldPort2Reserved =
    port2Reserved;

  String oldUser1 =
    port1ReservedUser;

  String oldUser2 =
    port2ReservedUser;


  // ===================================================
  // RESET RESERVATION STATE
  // ===================================================

  port1Reserved = false;
  port2Reserved = false;

  port1ReservedUser = "";
  port2ReservedUser = "";


  // ===================================================
  // READ ACTIVE RESERVATIONS
  // ===================================================

  JsonArray reservations =
    doc["activeReservations"]
      .as<JsonArray>();


  if (!reservations.isNull()) {

    for (
      JsonObject reservation :
      reservations
    ) {

      int portNumber =
        reservation["portNumber"] | 0;


      String userId =
        reservation["userId"]
          .as<String>();


      // Support user._id as well

      if (
        userId.length() == 0 &&
        reservation["user"]["_id"]
      ) {

        userId =
          reservation["user"]["_id"]
            .as<String>();
      }


      Serial.println();
      Serial.println(
        "ACTIVE RESERVATION FOUND"
      );

      Serial.print(
        "Port number: "
      );

      Serial.println(
        portNumber
      );

      Serial.print(
        "User ID: "
      );

      Serial.println(
        userId
      );


      // =================================================
      // PORT 1
      // =================================================

      if (portNumber == 1) {

        port1Reserved = true;

        port1ReservedUser =
          userId;
      }


      // =================================================
      // PORT 2
      // =================================================

      else if (portNumber == 2) {

        port2Reserved = true;

        port2ReservedUser =
          userId;
      }
    }
  }


  // ===================================================
  // RESERVATION CHANGES
  // ===================================================

  bool port1Changed =
    port1Reserved != oldPort1Reserved ||
    port1ReservedUser != oldUser1;

  bool port2Changed =
    port2Reserved != oldPort2Reserved ||
    port2ReservedUser != oldUser2;


  // ===================================================
  // PORT 1 CHANGE
  // ===================================================

  if (port1Changed) {

    Serial.println();
    Serial.println(
      "******** PORT 1 RESERVATION CHANGED ********"
    );


    if (port1Reserved) {

      Serial.println(
        "PORT 1: NOW RESERVED"
      );

      Serial.print(
        "Reserved user: "
      );

      Serial.println(
        port1ReservedUser
      );


      // New reservation starts locked

      port1Unlocked = false;


      Serial.println(
        "PORT 1: LOCKING RELAY"
      );

    } else {

      Serial.println(
        "PORT 1: RESERVATION REMOVED"
      );

      port1Unlocked = false;

      Serial.println(
        "PORT 1: OPENING RELAY"
      );
    }
  }


  // ===================================================
  // PORT 2 CHANGE
  // ===================================================

  if (port2Changed) {

    Serial.println();
    Serial.println(
      "******** PORT 2 RESERVATION CHANGED ********"
    );


    if (port2Reserved) {

      Serial.println(
        "PORT 2: NOW RESERVED"
      );

      Serial.print(
        "Reserved user: "
      );

      Serial.println(
        port2ReservedUser
      );


      // New reservation starts locked

      port2Unlocked = false;


      Serial.println(
        "PORT 2: LOCKING RELAY"
      );

    } else {

      Serial.println(
        "PORT 2: RESERVATION REMOVED"
      );

      port2Unlocked = false;

      Serial.println(
        "PORT 2: OPENING RELAY"
      );
    }
  }


  // ===================================================
  // APPLY RESERVATION STATE TO RELAYS
  // ===================================================

  updateRelays();

  printReservationStatus();


  http.end();
}


// =====================================================
// READ RFID USER ID
// =====================================================

String readRFIDUserId() {

  String uid = "";


  for (
    byte i = 0;
    i < rfid.uid.size;
    i++
  ) {

    if (
      rfid.uid.uidByte[i] < 0x10
    ) {

      uid += "0";
    }


    uid +=
      String(
        rfid.uid.uidByte[i],
        HEX
      );
  }


  uid.toLowerCase();

  return uid;
}


// =====================================================
// HANDLE RFID
// =====================================================

void handleRFID() {

  if (
    !rfid.PICC_IsNewCardPresent()
  ) {

    return;
  }


  if (
    !rfid.PICC_ReadCardSerial()
  ) {

    return;
  }


  Serial.println();
  Serial.println("================================");
  Serial.println("RFID TAG DETECTED");
  Serial.println("================================");


  String scannedUserId =
    readRFIDUserId();


  Serial.print(
    "RFID User ID: "
  );

  Serial.println(
    scannedUserId
  );


  MFRC522::PICC_Type cardType =
    rfid.PICC_GetType(
      rfid.uid.sak
    );


  Serial.print(
    "Card type: "
  );

  Serial.println(
    rfid.PICC_GetTypeName(
      cardType
    )
  );


  bool matched = false;


  // ===================================================
  // PORT 1
  // ===================================================

  if (
    port1Reserved &&
    scannedUserId ==
      port1ReservedUser
  ) {

    matched = true;

    port1Unlocked = true;


    setRelay(
      RELAY_PORT1,
      true
    );


    Serial.println();
    Serial.println(
      "******** RFID AUTHORIZED ********"
    );

    Serial.println(
      "PORT 1 | type1"
    );

    Serial.println(
      "USER MATCHED"
    );

    Serial.println(
      "PORT 1 RELAY: HIGH"
    );

    Serial.println(
      "PORT 1: OPEN / UNLOCKED"
    );
  }


  // ===================================================
  // PORT 2
  // ===================================================

  if (
    port2Reserved &&
    scannedUserId ==
      port2ReservedUser
  ) {

    matched = true;

    port2Unlocked = true;


    setRelay(
      RELAY_PORT2,
      true
    );


    Serial.println();
    Serial.println(
      "******** RFID AUTHORIZED ********"
    );

    Serial.println(
      "PORT 2 | type2"
    );

    Serial.println(
      "USER MATCHED"
    );

    Serial.println(
      "PORT 2 RELAY: HIGH"
    );

    Serial.println(
      "PORT 2: OPEN / UNLOCKED"
    );
  }


  // ===================================================
  // INVALID RFID
  // ===================================================

  if (!matched) {

    Serial.println();
    Serial.println(
      "******** RFID NOT AUTHORIZED ********"
    );


    if (port1Reserved) {

      Serial.println(
        "PORT 1: RESERVED"
      );
    }


    if (port2Reserved) {

      Serial.println(
        "PORT 2: RESERVED"
      );
    }


    Serial.println(
      "NO MATCHING RESERVATION"
    );

    Serial.println(
      "RELAYS REMAIN LOCKED"
    );


    if (
      port1Reserved &&
      !port1Unlocked
    ) {

      setRelay(
        RELAY_PORT1,
        false
      );
    }


    if (
      port2Reserved &&
      !port2Unlocked
    ) {

      setRelay(
        RELAY_PORT2,
        false
      );
    }
  }


  Serial.println("================================");


  rfid.PICC_HaltA();

  rfid.PCD_StopCrypto1();


  delay(1000);
}


// =====================================================
// UPLOAD DATA TO BACKEND
// =====================================================

void uploadBackend() {

  if (
    WiFi.status() != WL_CONNECTED
  ) {

    Serial.println(
      "Backend: WiFi disconnected"
    );

    return;
  }


  HTTPClient http;


  http.begin(
    stationUpdateUrl
  );


  http.addHeader(
    "Content-Type",
    "application/json"
  );


  StaticJsonDocument<2200> doc;


  // ===================================================
  // STATION
  // ===================================================

  doc["stationId"] =
    stationId;

  doc["name"] =
    stationName;

  doc["latitude"] =
    12.934533;

  doc["longitude"] =
    77.626579;


  // ===================================================
  // AVAILABLE LOGIC
  //
  // Available only when:
  //
  // 1. Not physically being used
  // 2. Not reserved
  //
  // ===================================================

  bool port1Available =
    !port1Used &&
    !port1Reserved;

  bool port2Available =
    !port2Used &&
    !port2Reserved;


  int portsAvailable = 0;


  if (port1Available) {
    portsAvailable++;
  }

  if (port2Available) {
    portsAvailable++;
  }


  doc["portsAvailable"] =
    portsAvailable;


  // ===================================================
  // PORT TYPES
  // ===================================================

  JsonObject portTypes =
    doc.createNestedObject(
      "portTypes"
    );


  // ===================================================
  // TYPE 1
  // ===================================================

  JsonObject type1 =
    portTypes.createNestedObject(
      "type1"
    );

  type1["total"] =
    1;

  type1["available"] =
    port1Available
      ? 1
      : 0;


  JsonArray type1Locks =
    type1.createNestedArray(
      "locks"
    );


  // IMPORTANT:
  // Mongoose expects lock OBJECTS,
  // NOT numbers.
  //
  // OLD:
  // type1Locks.add(1);
  //
  // NEW:
  // { "portNumber": 1, "occupied": false }

  if (
    port1Reserved &&
    !port1Unlocked
  ) {

    JsonObject lock1 =
      type1Locks.createNestedObject();

    lock1["portNumber"] =
      1;

    lock1["occupied"] =
      false;

    lock1["lastSeenAt"] =
      millis();
  }


  // ===================================================
  // TYPE 2
  // ===================================================

  JsonObject type2 =
    portTypes.createNestedObject(
      "type2"
    );

  type2["total"] =
    1;

  type2["available"] =
    port2Available
      ? 1
      : 0;


  JsonArray type2Locks =
    type2.createNestedArray(
      "locks"
    );


  // IMPORTANT:
  // Send OBJECT instead of number.

  if (
    port2Reserved &&
    !port2Unlocked
  ) {

    JsonObject lock2 =
      type2Locks.createNestedObject();

    lock2["portNumber"] =
      2;

    lock2["occupied"] =
      false;

    lock2["lastSeenAt"] =
      millis();
  }


  // ===================================================
  // PORT DATA
  // ===================================================

  JsonObject ports =
    doc.createNestedObject(
      "ports"
    );


  // ===================================================
  // PORT 1
  // ===================================================

  JsonObject port1 =
    ports.createNestedObject(
      "port1"
    );


  port1["portNumber"] =
    1;

  port1["chargerType"] =
    "type1";

  port1["voltage"] =
    voltage1;

  port1["current"] =
    current1;

  port1["used"] =
    port1Used;

  port1["available"] =
    port1Available;

  port1["reserved"] =
    port1Reserved;

  port1["unlocked"] =
    port1Unlocked;


  // ===================================================
  // PORT 2
  // ===================================================

  JsonObject port2 =
    ports.createNestedObject(
      "port2"
    );


  port2["portNumber"] =
    2;

  port2["chargerType"] =
    "type2";

  port2["voltage"] =
    voltage2;

  port2["current"] =
    current2;

  port2["used"] =
    port2Used;

  port2["available"] =
    port2Available;

  port2["reserved"] =
    port2Reserved;

  port2["unlocked"] =
    port2Unlocked;


  // ===================================================
  // SERIALIZE
  // ===================================================

  String payload;


  serializeJson(
    doc,
    payload
  );


  Serial.println();
  Serial.println("================================");
  Serial.println("UPLOADING STATION DATA");
  Serial.println("================================");

  Serial.println(
    payload
  );


  // ===================================================
  // POST
  // ===================================================

  int responseCode =
    http.POST(
      payload
    );


  if (responseCode > 0) {

    Serial.print(
      "Backend HTTP: "
    );

    Serial.println(
      responseCode
    );


    String response =
      http.getString();


    Serial.println(
      "Backend response:"
    );

    Serial.println(
      response
    );

  } else {

    Serial.print(
      "Backend upload failed: "
    );

    Serial.println(
      http.errorToString(
        responseCode
      )
    );
  }


  http.end();
}


// =====================================================
// DEBUG GET STATION
// =====================================================

void debugGetStation() {

  if (
    WiFi.status() != WL_CONNECTED
  ) {

    Serial.println(
      "DEBUG GET: WiFi disconnected"
    );

    return;
  }


  const char* debugUrl =
    "http://10.78.27.140:3000/maps/get-station/68bfe3cb4939f7e3e2820c77";


  HTTPClient http;


  http.begin(
    debugUrl
  );


  int responseCode =
    http.GET();


  Serial.println();
  Serial.println("================================");
  Serial.println("BACKEND DEBUG GET");
  Serial.println("================================");

  Serial.print(
    "HTTP STATUS: "
  );

  Serial.println(
    responseCode
  );


  if (responseCode > 0) {

    String response =
      http.getString();


    StaticJsonDocument<4096> doc;


    DeserializationError error =
      deserializeJson(
        doc,
        response
      );


    if (!error) {

      Serial.print(
        "Backend portsAvailable: "
      );

      Serial.println(
        doc["portsAvailable"] | -1
      );


      Serial.print(
        "Backend type1.available: "
      );

      Serial.println(
        doc["portTypes"]["type1"]["available"] | -1
      );


      Serial.print(
        "Backend type2.available: "
      );

      Serial.println(
        doc["portTypes"]["type2"]["available"] | -1
      );


      Serial.println(
        "--------------------------------"
      );


      Serial.print(
        "ESP Port 1 reserved: "
      );

      Serial.println(
        port1Reserved
          ? "YES"
          : "NO"
      );


      Serial.print(
        "ESP Port 1 unlocked: "
      );

      Serial.println(
        port1Unlocked
          ? "YES"
          : "NO"
      );


      Serial.print(
        "ESP Port 1 used: "
      );

      Serial.println(
        port1Used
          ? "YES"
          : "NO"
      );


      Serial.println(
        "--------------------------------"
      );


      Serial.print(
        "ESP Port 2 reserved: "
      );

      Serial.println(
        port2Reserved
          ? "YES"
          : "NO"
      );


      Serial.print(
        "ESP Port 2 unlocked: "
      );

      Serial.println(
        port2Unlocked
          ? "YES"
          : "NO"
      );


      Serial.print(
        "ESP Port 2 used: "
      );

      Serial.println(
        port2Used
          ? "YES"
          : "NO"
      );


      Serial.println(
        "================================"
      );

    } else {

      Serial.print(
        "Backend JSON parse error: "
      );

      Serial.println(
        error.c_str()
      );
    }

  } else {

    Serial.print(
      "DEBUG GET FAILED: "
    );

    Serial.println(
      http.errorToString(
        responseCode
      )
    );
  }


  http.end();
}


// =====================================================
// CONNECT WIFI
// =====================================================

void connectWiFi() {

  Serial.println();
  Serial.println(
    "Connecting to WiFi..."
  );


  WiFi.begin(
    ssid,
    password
  );


  while (
    WiFi.status() != WL_CONNECTED
  ) {

    delay(500);

    Serial.print(".");
  }


  Serial.println();

  Serial.println(
    "WiFi connected"
  );


  Serial.print(
    "ESP32 IP: "
  );

  Serial.println(
    WiFi.localIP()
  );
}


// =====================================================
// SETUP
// =====================================================

void setup() {

  Serial.begin(
    115200
  );


  delay(2000);


  // ===================================================
  // ADC
  // ===================================================

  analogReadResolution(
    12
  );


  pinMode(
    ACS1_PIN,
    INPUT
  );

  pinMode(
    ACS2_PIN,
    INPUT
  );


  // ===================================================
  // RELAYS
  // ===================================================

  pinMode(
    RELAY_PORT1,
    OUTPUT
  );

  pinMode(
    RELAY_PORT2,
    OUTPUT
  );


  // ===================================================
  // START WITH BOTH PORTS OPEN
  // ===================================================

  setRelay(
    RELAY_PORT1,
    true
  );

  setRelay(
    RELAY_PORT2,
    true
  );


  // ===================================================
  // RFID
  // ===================================================

  SPI.begin(
    18,
    19,
    23,
    RFID_SS_PIN
  );


  rfid.PCD_Init();


  delay(100);


  // ===================================================
  // STARTUP
  // ===================================================

  Serial.println();
  Serial.println("================================");
  Serial.println("ESP32 EV CHARGING STATION");
  Serial.println("================================");

  Serial.println(
    "Port 1: type1"
  );

  Serial.println(
    "Port 2: type2"
  );

  Serial.println(
    "Relay HIGH = OPEN / CONDUCTING"
  );

  Serial.println(
    "Relay LOW = CLOSED / LOCKED"
  );

  Serial.println(
    "Reservation controls relay."
  );

  Serial.println(
    "RFID unlocks matching reservation."
  );


  // ===================================================
  // WIFI
  // ===================================================

  connectWiFi();


  // ===================================================
  // ACS CALIBRATION
  // ===================================================

  calibrateSensors();


  // ===================================================
  // INITIAL RESERVATION CHECK
  // ===================================================

  Serial.println();
  Serial.println(
    "Checking reservations..."
  );


  checkReservations();


  Serial.println();
  Serial.println(
    "System ready."
  );
}


// =====================================================
// MAIN LOOP
// =====================================================

void loop() {

  unsigned long now =
    millis();


  // ===================================================
  // RFID
  // ===================================================

  handleRFID();


  // ===================================================
  // ACS SENSOR
  // ===================================================

  if (
    now - lastSensorRead >=
    SENSOR_INTERVAL
  ) {

    lastSensorRead =
      now;


    readSensors();
  }


  // ===================================================
  // RESERVATION
  // ===================================================

  if (
    now - lastReservationCheck >=
    RESERVATION_INTERVAL
  ) {

    lastReservationCheck =
      now;


    checkReservations();
  }


  // ===================================================
  // BACKEND UPDATE
  // ===================================================

  if (
    now - lastServerUpdate >=
    SERVER_INTERVAL
  ) {

    lastServerUpdate =
      now;


    uploadBackend();
  }


  // ===================================================
  // DEBUG BACKEND GET
  // ===================================================

  if (
    now - lastDebugGet >=
    DEBUG_INTERVAL
  ) {

    lastDebugGet =
      now;


    debugGetStation();
  }
}