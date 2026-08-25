#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <SPI.h>
#include <MFRC522.h>
#include <math.h>

#define ACS1_PIN 34
#define ACS2_PIN 35

const int CURRENT_SAMPLES = 500;

const float ACS_SENSITIVITY = 0.100;

const float CURRENT_THRESHOLD = 0.08;


#define VOLTAGE_SENSOR_1 32
#define VOLTAGE_SENSOR_2 33

const int VOLTAGE_SAMPLES = 100;

const float VOLTAGE_DIVIDER_RATIO = 5.0;


#define RFID_SS_PIN 5
#define RFID_RST_PIN 22

MFRC522 rfid(
  RFID_SS_PIN,
  RFID_RST_PIN
);

MFRC522::MIFARE_Key key;

byte RFID_DATA_BLOCKS[] = {
  4,
  5,
  6
};

#define RELAY_PORT1 26
#define RELAY_PORT2 27

const char* ssid = "SaN";
const char* password = "88888888";

const char* stationId =
  "68bfe3cb4939f7e3e2820c77";

const char* stationName =
  "Kormangala";

const char* stationUpdateUrl =
  "http://10.78.27.140:3000/maps/update-stations";

const char* reservationUrl =
  "http://10.78.27.140:3000/reservation/esp?stationId=68bfe3cb4939f7e3e2820c77";

const char* reservationSuccessBaseUrl =
  "http://10.78.27.140:3000/reservation/success/";

const unsigned long SENSOR_INTERVAL =
  1000;

const unsigned long SERVER_INTERVAL =
  5000;

const unsigned long RESERVATION_INTERVAL =
  5000;

const unsigned long DEBUG_INTERVAL =
  5000;

float zero1 = 0.0;
float zero2 = 0.0;

float acsVoltage1 = 0.0;
float acsVoltage2 = 0.0;

float current1 = 0.0;
float current2 = 0.0;


float voltage1 = 0.0;
float voltage2 = 0.0;


bool port1Used = false;
bool port2Used = false;


bool port1Reserved = false;
bool port2Reserved = false;

bool port1Unlocked = false;
bool port2Unlocked = false;

String port1ReservedUser = "";
String port2ReservedUser = "";


unsigned long lastSensorRead = 0;
unsigned long lastServerUpdate = 0;
unsigned long lastReservationCheck = 0;
unsigned long lastDebugGet = 0;



// READ ACS712 SENSOR VOLTAGE


float readACSSensorVoltage(int pin) {

  long total = 0;

  for (int i = 0; i < CURRENT_SAMPLES; i++) {

    total += analogRead(pin);

    delayMicroseconds(200);
  }

  float adc =
    (float)total / CURRENT_SAMPLES;

  return (adc / 4095.0) * 3.3;
}



// READ EXTERNAL VOLTAGE SENSOR


float readVoltageSensor(int pin) {

  long total = 0;

  for (int i = 0; i < VOLTAGE_SAMPLES; i++) {

    total += analogRead(pin);

    delayMicroseconds(100);
  }

  float adc =
    (float)total / VOLTAGE_SAMPLES;

  // ESP32 ADC voltage
  float adcVoltage =
    (adc / 4095.0) * 3.3;

  // 0-25V module approximately 5:1 divider
  float inputVoltage =
    adcVoltage * VOLTAGE_DIVIDER_RATIO;

  return inputVoltage;
}



// CALIBRATE ACS712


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
    readACSSensorVoltage(ACS1_PIN);

  zero2 =
    readACSSensorVoltage(ACS2_PIN);

  Serial.print(
    "Port 1 ACS zero voltage: "
  );

  Serial.print(
    zero1,
    4
  );

  Serial.println(" V");

  Serial.print(
    "Port 2 ACS zero voltage: "
  );

  Serial.print(
    zero2,
    4
  );

  Serial.println(" V");

  Serial.println(
    "Calibration complete."
  );

  Serial.println(
    "================================"
  );
}



// READ ALL SENSORS


void readSensors() {

  // ---------------------------------------------------
  // ACS712
  // ---------------------------------------------------

  acsVoltage1 =
    readACSSensorVoltage(ACS1_PIN);

  acsVoltage2 =
    readACSSensorVoltage(ACS2_PIN);

  current1 =
    fabs(
      (acsVoltage1 - zero1) /
      ACS_SENSITIVITY
    );

  current2 =
    fabs(
      (acsVoltage2 - zero2) /
      ACS_SENSITIVITY
    );


  // ---------------------------------------------------
  // PHYSICAL USAGE
  // ---------------------------------------------------

  port1Used =
    current1 >= CURRENT_THRESHOLD;

  port2Used =
    current2 >= CURRENT_THRESHOLD;


  // ---------------------------------------------------
  // EXTERNAL VOLTAGE SENSORS
  // ---------------------------------------------------

  voltage1 =
    readVoltageSensor(
      VOLTAGE_SENSOR_1
    );

  voltage2 =
    readVoltageSensor(
      VOLTAGE_SENSOR_2
    );


  // ---------------------------------------------------
  // SERIAL OUTPUT
  // ---------------------------------------------------

  Serial.println();
  Serial.println("--------------------------------");
  Serial.println("SENSOR STATUS");

  Serial.println();

  Serial.println("PORT 1");

  Serial.print("Voltage Sensor: ");
  Serial.print(
    voltage1,
    3
  );
  Serial.println(" V");

  Serial.print("ACS Voltage: ");
  Serial.print(
    acsVoltage1,
    4
  );
  Serial.println(" V");

  Serial.print("Current: ");
  Serial.print(
    current1,
    4
  );
  Serial.println(" A");

  Serial.print("Physical usage: ");

  Serial.println(
    port1Used
      ? "USED"
      : "UNUSED"
  );


  Serial.println();

  Serial.println("PORT 2");

  Serial.print("Voltage Sensor: ");
  Serial.print(
    voltage2,
    3
  );
  Serial.println(" V");

  Serial.print("ACS Voltage: ");
  Serial.print(
    acsVoltage2,
    4
  );
  Serial.println(" V");

  Serial.print("Current: ");
  Serial.print(
    current2,
    4
  );
  Serial.println(" A");

  Serial.print("Physical usage: ");

  Serial.println(
    port2Used
      ? "USED"
      : "UNUSED"
  );

  Serial.println("--------------------------------");
}



// SET RELAY

//
// HIGH = OPEN / CONDUCTING
// LOW  = CLOSED / LOCKED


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



// PRINT RELAY STATE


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



// UPDATE RELAYS FROM RESERVATION STATE


void updateRelays() {

  Serial.println();
  Serial.println("================================");
  Serial.println("UPDATING RELAYS FROM RESERVATION");
  Serial.println("================================");


 
  // PORT 1
 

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


 
  // PORT 2
 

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

  Serial.println(
    "================================"
  );
}



// PRINT RESERVATION STATUS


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



// CHECK RESERVATIONS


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


 
  // SAVE OLD STATE
 

  bool oldPort1Reserved =
    port1Reserved;

  bool oldPort2Reserved =
    port2Reserved;

  String oldUser1 =
    port1ReservedUser;

  String oldUser2 =
    port2ReservedUser;


 
  // RESET RESERVATION STATE
 

  port1Reserved = false;
  port2Reserved = false;

  port1ReservedUser = "";
  port2ReservedUser = "";


 
  // READ ACTIVE RESERVATIONS
 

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


 
  // RESERVATION CHANGES
 

  bool port1Changed =
    port1Reserved != oldPort1Reserved ||
    port1ReservedUser != oldUser1;

  bool port2Changed =
    port2Reserved != oldPort2Reserved ||
    port2ReservedUser != oldUser2;


 
  // PORT 1 CHANGE
 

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


 
  // PORT 2 CHANGE
 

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


 
  // APPLY RELAY STATE
 

  updateRelays();

  printReservationStatus();

  http.end();
}



// READ RFID UID


String readRFIDUID() {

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

    uid += String(
      rfid.uid.uidByte[i],
      HEX
    );
  }

  uid.toUpperCase();

  return uid;
}



// READ JSON FROM MIFARE CLASSIC

//
// JSON is stored across blocks:
//
// Block 4 -> first 16 bytes
// Block 5 -> next 16 bytes
// Block 6 -> next 16 bytes
//
// Example:
// {"id":"6a05ece183da679b895d67a7"}


String readRFIDJson() {

  String json = "";

  MFRC522::StatusCode status;


  for (
    byte b = 0;
    b < sizeof(RFID_DATA_BLOCKS);
    b++
  ) {

    byte block =
      RFID_DATA_BLOCKS[b];

    byte buffer[18];

    byte bufferSize =
      sizeof(buffer);


    Serial.print(
      "Authenticating block "
    );

    Serial.print(
      block
    );

    Serial.println(
      "..."
    );


    // Authenticate
    status =
      rfid.PCD_Authenticate(
        MFRC522::PICC_CMD_MF_AUTH_KEY_A,
        block,
        &key,
        &(rfid.uid)
      );


    if (
      status != MFRC522::STATUS_OK
    ) {

      Serial.print(
        "Authentication failed for block "
      );

      Serial.print(
        block
      );

      Serial.print(
        ": "
      );

      Serial.println(
        rfid.GetStatusCodeName(
          status
        )
      );

      return "";
    }


    // Read block
    status =
      rfid.MIFARE_Read(
        block,
        buffer,
        &bufferSize
      );


    if (
      status != MFRC522::STATUS_OK
    ) {

      Serial.print(
        "Read failed for block "
      );

      Serial.print(
        block
      );

      Serial.print(
        ": "
      );

      Serial.println(
        rfid.GetStatusCodeName(
          status
        )
      );

      return "";
    }


    Serial.print(
      "Block "
    );

    Serial.print(
      block
    );

    Serial.print(
      ": "
    );


    // Add bytes to JSON
    for (
      byte i = 0;
      i < 16;
      i++
    ) {

      byte c = buffer[i];


      Serial.print(
        c,
        HEX
      );

      Serial.print(
        " "
      );


      // Stop at null bytes
      if (c == 0x00) {
        continue;
      }


      // Only append printable characters
      if (
        c >= 32 &&
        c <= 126
      ) {

        json +=
          (char)c;
      }
    }


    Serial.println();
  }


  json.trim();

  return json;
}



// SEND RESERVATION SUCCESS

//
// POST:
// /reservation/success/:userId
//
// No body required.


bool sendReservationSuccess(
  String userId
) {

  if (
    userId.length() == 0
  ) {

    Serial.println(
      "ERROR: Empty user ID"
    );

    return false;
  }


  if (
    WiFi.status() != WL_CONNECTED
  ) {

    Serial.println(
      "Cannot complete reservation: WiFi disconnected"
    );

    return false;
  }


  String url =
    String(
      reservationSuccessBaseUrl
    ) +
    userId;


  Serial.println();
  Serial.println(
    "================================"
  );

  Serial.println(
    "COMPLETING RESERVATION"
  );

  Serial.println(
    "================================"
  );

  Serial.print(
    "User ID: "
  );

  Serial.println(
    userId
  );

  Serial.print(
    "POST URL: "
  );

  Serial.println(
    url
  );


  HTTPClient http;

  http.begin(
    url
  );


  // No body required
  int responseCode =
    http.POST("");


  Serial.print(
    "Success HTTP status: "
  );

  Serial.println(
    responseCode
  );


  if (
    responseCode > 0
  ) {

    String response =
      http.getString();

    Serial.println(
      "Backend response:"
    );

    Serial.println(
      response
    );


    if (
      responseCode >= 200 &&
      responseCode < 300
    ) {

      Serial.println(
        "RESERVATION COMPLETED SUCCESSFULLY"
      );

      http.end();

      return true;
    }
  }


  Serial.print(
    "Reservation completion failed: "
  );

  Serial.println(
    http.errorToString(
      responseCode
    )
  );


  http.end();

  return false;
}



// HANDLE RFID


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
  Serial.println("RFID CARD DETECTED");
  Serial.println("================================");


 
  // UID INFORMATION
 

  String uid =
    readRFIDUID();


  Serial.print(
    "UID: "
  );

  Serial.println(
    uid
  );


  Serial.print(
    "UID Size: "
  );

  Serial.print(
    rfid.uid.size
  );

  Serial.println(
    " bytes"
  );


 
  // CARD TYPE
 

  MFRC522::PICC_Type cardType =
    rfid.PICC_GetType(
      rfid.uid.sak
    );


  Serial.print(
    "Card Type: "
  );

  Serial.println(
    rfid.PICC_GetTypeName(
      cardType
    )
  );


  Serial.print(
    "SAK: 0x"
  );

  Serial.println(
    rfid.uid.sak,
    HEX
  );


 
  // CHECK MIFARE CLASSIC
 

  if (
    cardType !=
      MFRC522::PICC_TYPE_MIFARE_MINI &&
    cardType !=
      MFRC522::PICC_TYPE_MIFARE_1K &&
    cardType !=
      MFRC522::PICC_TYPE_MIFARE_4K
  ) {

    Serial.println(
      "ERROR: RFID is not MIFARE Classic."
    );

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    delay(1000);

    return;
  }


 
  // READ JSON
 

  Serial.println();
  Serial.println(
    "READING JSON FROM RFID..."
  );

  Serial.println(
    "--------------------------------"
  );


  String json =
    readRFIDJson();


  if (
    json.length() == 0
  ) {

    Serial.println(
      "ERROR: Could not read JSON."
    );

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    delay(1000);

    return;
  }


  Serial.println();
  Serial.println(
    "RFID JSON:"
  );

  Serial.println(
    json
  );


 
  // PARSE JSON
 

  StaticJsonDocument<256> doc;

  DeserializationError error =
    deserializeJson(
      doc,
      json
    );


  if (error) {

    Serial.print(
      "RFID JSON parse error: "
    );

    Serial.println(
      error.c_str()
    );

    Serial.println(
      "The tag must contain something like:"
    );

    Serial.println(
      "{\"id\":\"6a05ece183da679b895d67a7\"}"
    );

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    delay(1000);

    return;
  }


  String scannedUserId =
    doc["id"].as<String>();


  scannedUserId.trim();


  Serial.println();
  Serial.println(
    "================================"
  );

  Serial.println(
    "RFID USER DATA"
  );

  Serial.println(
    "================================"
  );

  Serial.print(
    "User ID from RFID: "
  );

  Serial.println(
    scannedUserId
  );


  if (
    scannedUserId.length() == 0
  ) {

    Serial.println(
      "ERROR: RFID JSON has no id."
    );

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    delay(1000);

    return;
  }


 
  // CHECK PORT 1
 

  bool port1Match =
    port1Reserved &&
    scannedUserId ==
      port1ReservedUser;


 
  // CHECK PORT 2
 

  bool port2Match =
    port2Reserved &&
    scannedUserId ==
      port2ReservedUser;


 
  // PORT 1 AUTHORIZED
 

  if (port1Match) {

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

    Serial.print(
      "User ID: "
    );

    Serial.println(
      scannedUserId
    );


    // Unlock relay
    port1Unlocked = true;

    setRelay(
      RELAY_PORT1,
      true
    );


    Serial.println(
      "PORT 1 RELAY: HIGH"
    );

    Serial.println(
      "PORT 1: OPEN / UNLOCKED"
    );


    // -------------------------------------------------
    // COMPLETE RESERVATION
    // -------------------------------------------------

    bool completed =
      sendReservationSuccess(
        scannedUserId
      );


    if (completed) {

      Serial.println(
        "PORT 1 RESERVATION COMPLETED"
      );

      // Reservation is now completed on backend.
      // Local state can be cleared.
      port1Reserved = false;
      port1ReservedUser = "";
      port1Unlocked = false;

      setRelay(
        RELAY_PORT1,
        true
      );

      Serial.println(
        "PORT 1: NOW AVAILABLE"
      );

    } else {

      Serial.println(
        "Reservation completion failed."
      );

      Serial.println(
        "Keeping PORT 1 unlocked locally."
      );
    }
  }


 
  // PORT 2 AUTHORIZED
 

  else if (port2Match) {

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

    Serial.print(
      "User ID: "
    );

    Serial.println(
      scannedUserId
    );


    // Unlock relay
    port2Unlocked = true;

    setRelay(
      RELAY_PORT2,
      true
    );


    Serial.println(
      "PORT 2 RELAY: HIGH"
    );

    Serial.println(
      "PORT 2: OPEN / UNLOCKED"
    );


    // -------------------------------------------------
    // COMPLETE RESERVATION
    // -------------------------------------------------

    bool completed =
      sendReservationSuccess(
        scannedUserId
      );


    if (completed) {

      Serial.println(
        "PORT 2 RESERVATION COMPLETED"
      );

      // Reservation completed on backend.
      port2Reserved = false;
      port2ReservedUser = "";
      port2Unlocked = false;

      setRelay(
        RELAY_PORT2,
        true
      );

      Serial.println(
        "PORT 2: NOW AVAILABLE"
      );

    } else {

      Serial.println(
        "Reservation completion failed."
      );

      Serial.println(
        "Keeping PORT 2 unlocked locally."
      );
    }
  }


 
  // INVALID RFID
 

  else {

    Serial.println();
    Serial.println(
      "******** RFID NOT AUTHORIZED ********"
    );


    Serial.println(
      "RFID User ID does not match an active reservation."
    );


    if (port1Reserved) {

      Serial.print(
        "PORT 1 reserved for: "
      );

      Serial.println(
        port1ReservedUser
      );
    }


    if (port2Reserved) {

      Serial.print(
        "PORT 2 reserved for: "
      );

      Serial.println(
        port2ReservedUser
      );
    }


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


  Serial.println();
  Serial.println(
    "================================"
  );


  // Stop RFID communication
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();


  // Prevent immediately reading same tag repeatedly
  delay(1500);
}



// UPLOAD DATA TO BACKEND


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


 
  // STATION
 

  doc["stationId"] =
    stationId;

  doc["name"] =
    stationName;

  doc["latitude"] =
    12.934533;

  doc["longitude"] =
    77.626579;


 
  // AVAILABLE LOGIC
 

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


 
  // PORT TYPES
 

  JsonObject portTypes =
    doc.createNestedObject(
      "portTypes"
    );


 
  // TYPE 1
 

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


 
  // TYPE 2
 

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


 
  // PORT DATA
 

  JsonObject ports =
    doc.createNestedObject(
      "ports"
    );


 
  // PORT 1
 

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


 
  // PORT 2
 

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


 
  // SERIALIZE
 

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


 
  // POST
 

  int responseCode =
    http.POST(
      payload
    );


  if (
    responseCode > 0
  ) {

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



// DEBUG GET STATION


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


  if (
    responseCode > 0
  ) {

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



// CONNECT WIFI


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

    Serial.print(
      "."
    );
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



// SETUP


void setup() {

  Serial.begin(
    115200
  );

  delay(2000);


 
  // ADC
 

  analogReadResolution(
    12
  );


  // ACS712
  pinMode(
    ACS1_PIN,
    INPUT
  );

  pinMode(
    ACS2_PIN,
    INPUT
  );


  // Voltage sensors
  pinMode(
    VOLTAGE_SENSOR_1,
    INPUT
  );

  pinMode(
    VOLTAGE_SENSOR_2,
    INPUT
  );

  pinMode(
    RELAY_PORT1,
    OUTPUT
  );

  pinMode(
    RELAY_PORT2,
    OUTPUT
  );

  setRelay(
    RELAY_PORT1,
    true
  );

  setRelay(
    RELAY_PORT2,
    true
  );

  for (
    byte i = 0;
    i < 6;
    i++
  ) {

    key.keyByte[i] =
      0xFF;
  }

  SPI.begin(
    18,
    19,
    23,
    RFID_SS_PIN
  );


  rfid.PCD_Init();

  delay(100);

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
    "RFID JSON authenticates reservation."
  );

  Serial.println(
    "RFID blocks: 4, 5, 6"
  );

  connectWiFi();

  calibrateSensors();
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

void loop() {

  unsigned long now =
    millis();
  handleRFID();
  if (
    now - lastSensorRead >=
    SENSOR_INTERVAL
  ) {

    lastSensorRead =
      now;

    readSensors();
  }

  if (
    now - lastReservationCheck >=
    RESERVATION_INTERVAL
  ) {

    lastReservationCheck =
      now;

    checkReservations();
  }
  if (
    now - lastServerUpdate >=
    SERVER_INTERVAL
  ) {
    lastServerUpdate =
      now;

    uploadBackend();
  }
  if (
    now - lastDebugGet >=
    DEBUG_INTERVAL
  ) {

    lastDebugGet =
      now;

    debugGetStation();
  }
}