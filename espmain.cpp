#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <SPI.h>
#include <MFRC522.h>

// ============================================================
//                      WIFI CONFIG
// ============================================================

const char* WIFI_SSID = "SaN";
const char* WIFI_PASSWORD = "88888888";

// IMPORTANT:
// Do NOT use localhost here.
//
// Use the LAN IP address of the computer running your
// Node.js backend.
//
// Example:
// 192.168.1.100
//
// Your ESP32 and backend computer must be on the same network.

const char* SERVER_IP = "10.94.146.140";

const int SERVER_PORT = 3000;


// ============================================================
//                    STATION CONFIG
// ============================================================

const char* STATION_ID =
    "68bfe3cb4939f7e3e2820c77";


// ============================================================
//                    PORT CONFIGURATION
// ============================================================
//
// Physical Port 1
//      -> Backend chargerType = type1
//      -> Backend portNumber   = 1
//      -> Relay 1
//
// Physical Port 2
//      -> Backend chargerType = type2
//      -> Backend portNumber   = 2
//      -> Relay 2
//
// ============================================================

#define PORT1_NUMBER 1
#define PORT2_NUMBER 2

const char* PORT1_TYPE = "type1";
const char* PORT2_TYPE = "type2";


// ============================================================
//                    RELAY CONFIGURATION
// ============================================================
//
// IMPORTANT BEHAVIOR:
//
// UNUSED:
//     Relay HIGH
//     Circuit ON
//
// RESERVED:
//     Relay LOW
//     Circuit OFF
//
// VALID RFID:
//     Relay HIGH
//     Circuit ON
//
// INVALID RFID:
//     Relay stays LOW
//     Circuit stays OFF
//
// RESERVATION EXPIRES:
//     Relay HIGH
//     Circuit ON
//
// ============================================================

#define PORT1_RELAY_PIN 26
#define PORT2_RELAY_PIN 27


// Relay HIGH = conducting / circuit ON
#define RELAY_ON HIGH

// Relay LOW = circuit OFF
#define RELAY_OFF LOW


// ============================================================
//                    RFID CONFIGURATION
// ============================================================
//
// RC522:
//
// SDA / SS -> GPIO 5
// RST      -> GPIO 22
// SCK      -> GPIO 18
// MISO     -> GPIO 19
// MOSI     -> GPIO 23
//
// ============================================================

#define RFID_SS_PIN 5
#define RFID_RST_PIN 22

MFRC522 rfid(
    RFID_SS_PIN,
    RFID_RST_PIN
);


// ============================================================
//                    RFID KEY
// ============================================================
//
// Default MIFARE Classic Key A
//
// FF FF FF FF FF FF
//
// ============================================================

MFRC522::MIFARE_Key key;


// ============================================================
//                    RFID DATA BLOCKS
// ============================================================
//
// RFID contains:
//
// {"id":"6a05ece183da679b895d67a7"}
//
// Stored across blocks 4, 5 and 6.
//
// ============================================================

byte RFID_BLOCKS[] = {
    4,
    5,
    6
};


// ============================================================
//                    PORT 1 STATE
// ============================================================

bool port1Reserved = false;

bool port1AccessGranted = false;

String port1UserId = "";

String port1ReservationId = "";

String port1ExpiresAt = "";


// ============================================================
//                    PORT 2 STATE
// ============================================================

bool port2Reserved = false;

bool port2AccessGranted = false;

String port2UserId = "";

String port2ReservationId = "";

String port2ExpiresAt = "";


// ============================================================
//                    TIMERS
// ============================================================

unsigned long lastReservationCheck = 0;

const unsigned long RESERVATION_INTERVAL = 5000;


unsigned long lastRFIDScan = 0;

const unsigned long RFID_COOLDOWN = 2000;


// ============================================================
//                    RESERVATION URL
// ============================================================
//
// FINAL REQUEST:
//
// GET
//
// http://SERVER_IP:3000/reservation/esp?stationId=STATION_ID
//
// No login.
// No token.
// No Authorization header.
//
// ============================================================

String getReservationURL() {

    String url = "http://";

    url += SERVER_IP;

    url += ":";

    url += String(SERVER_PORT);

    url += "/reservation/esp?stationId=";

    url += STATION_ID;

    return url;
}


// ============================================================
//                    WIFI CONNECT
// ============================================================

void connectWiFi() {

    if (WiFi.status() == WL_CONNECTED) {
        return;
    }

    Serial.println();
    Serial.println(
        "================================================"
    );

    Serial.println(
        "[WIFI] Connecting to WiFi..."
    );

    Serial.print(
        "[WIFI] SSID: "
    );

    Serial.println(
        WIFI_SSID
    );

    WiFi.begin(
        WIFI_SSID,
        WIFI_PASSWORD
    );

    unsigned long startTime =
        millis();

    while (
        WiFi.status() != WL_CONNECTED &&
        millis() - startTime < 15000
    ) {

        delay(500);

        Serial.print(".");
    }

    Serial.println();

    if (
        WiFi.status() == WL_CONNECTED
    ) {

        Serial.println(
            "[WIFI] CONNECTED"
        );

        Serial.print(
            "[WIFI] ESP32 IP: "
        );

        Serial.println(
            WiFi.localIP()
        );

        Serial.print(
            "[WIFI] Gateway: "
        );

        Serial.println(
            WiFi.gatewayIP()
        );

    } else {

        Serial.println(
            "[WIFI] CONNECTION FAILED"
        );

        Serial.println(
            "[WIFI] Will retry automatically."
        );
    }

    Serial.println(
        "================================================"
    );
}


// ============================================================
//                    PORT 1 CIRCUIT ON
// ============================================================
//
// Unused or valid RFID.
//
// Relay HIGH.
//
// ============================================================

void turnPort1On() {

    digitalWrite(
        PORT1_RELAY_PIN,
        RELAY_ON
    );

    Serial.println();

    Serial.println(
        "[PORT 1] RELAY = HIGH"
    );

    Serial.println(
        "[PORT 1] CIRCUIT = ON"
    );

    Serial.println(
        "[PORT 1] TYPE = type1"
    );
}


// ============================================================
//                    PORT 1 CIRCUIT OFF
// ============================================================
//
// Reservation exists and user has not been validated.
//
// Relay LOW.
//
// ============================================================

void turnPort1Off() {

    digitalWrite(
        PORT1_RELAY_PIN,
        RELAY_OFF
    );

    Serial.println();

    Serial.println(
        "[PORT 1] RELAY = LOW"
    );

    Serial.println(
        "[PORT 1] CIRCUIT = OFF"
    );

    Serial.println(
        "[PORT 1] TYPE = type1"
    );
}


// ============================================================
//                    PORT 2 CIRCUIT ON
// ============================================================

void turnPort2On() {

    digitalWrite(
        PORT2_RELAY_PIN,
        RELAY_ON
    );

    Serial.println();

    Serial.println(
        "[PORT 2] RELAY = HIGH"
    );

    Serial.println(
        "[PORT 2] CIRCUIT = ON"
    );

    Serial.println(
        "[PORT 2] TYPE = type2"
    );
}


// ============================================================
//                    PORT 2 CIRCUIT OFF
// ============================================================

void turnPort2Off() {

    digitalWrite(
        PORT2_RELAY_PIN,
        RELAY_OFF
    );

    Serial.println();

    Serial.println(
        "[PORT 2] RELAY = LOW"
    );

    Serial.println(
        "[PORT 2] CIRCUIT = OFF"
    );

    Serial.println(
        "[PORT 2] TYPE = type2"
    );
}


// ============================================================
//                    CLEAR PORT 1
// ============================================================
//
// No active reservation.
//
// Port returns to unused.
//
// Circuit ON.
//
// ============================================================

void clearPort1Reservation() {

    if (port1Reserved) {

        Serial.println();

        Serial.println(
            "[PORT 1] Reservation is no longer active."
        );

        Serial.println(
            "[PORT 1] Returning to UNUSED state."
        );
    }

    port1Reserved = false;

    port1AccessGranted = false;

    port1UserId = "";

    port1ReservationId = "";

    port1ExpiresAt = "";

    // Unused = circuit ON

    turnPort1On();
}


// ============================================================
//                    CLEAR PORT 2
// ============================================================

void clearPort2Reservation() {

    if (port2Reserved) {

        Serial.println();

        Serial.println(
            "[PORT 2] Reservation is no longer active."
        );

        Serial.println(
            "[PORT 2] Returning to UNUSED state."
        );
    }

    port2Reserved = false;

    port2AccessGranted = false;

    port2UserId = "";

    port2ReservationId = "";

    port2ExpiresAt = "";

    // Unused = circuit ON

    turnPort2On();
}


// ============================================================
//                    PRINT STATUS
// ============================================================

void printPortStatus() {

    Serial.println();

    Serial.println(
        "================================================"
    );

    Serial.println(
        "                CURRENT PORT STATUS"
    );

    Serial.println(
        "================================================"
    );


    // --------------------------------------------------------
    // PORT 1
    // --------------------------------------------------------

    Serial.println();

    Serial.println(
        "PORT 1"
    );

    Serial.println(
        "Type: type1"
    );

    if (port1Reserved) {

        Serial.println(
            "Reservation: ACTIVE"
        );

        Serial.print(
            "User ID: "
        );

        Serial.println(
            port1UserId
        );

        Serial.print(
            "Reservation ID: "
        );

        Serial.println(
            port1ReservationId
        );

        Serial.print(
            "Expires At: "
        );

        Serial.println(
            port1ExpiresAt
        );

        if (
            port1AccessGranted
        ) {

            Serial.println(
                "Access: GRANTED"
            );

            Serial.println(
                "Relay: HIGH"
            );

            Serial.println(
                "Circuit: ON"
            );

        } else {

            Serial.println(
                "Access: WAITING FOR RFID"
            );

            Serial.println(
                "Relay: LOW"
            );

            Serial.println(
                "Circuit: OFF"
            );
        }

    } else {

        Serial.println(
            "Reservation: NONE"
        );

        Serial.println(
            "State: UNUSED"
        );

        Serial.println(
            "Relay: HIGH"
        );

        Serial.println(
            "Circuit: ON"
        );
    }


    // --------------------------------------------------------
    // PORT 2
    // --------------------------------------------------------

    Serial.println();

    Serial.println(
        "PORT 2"
    );

    Serial.println(
        "Type: type2"
    );

    if (port2Reserved) {

        Serial.println(
            "Reservation: ACTIVE"
        );

        Serial.print(
            "User ID: "
        );

        Serial.println(
            port2UserId
        );

        Serial.print(
            "Reservation ID: "
        );

        Serial.println(
            port2ReservationId
        );

        Serial.print(
            "Expires At: "
        );

        Serial.println(
            port2ExpiresAt
        );

        if (
            port2AccessGranted
        ) {

            Serial.println(
                "Access: GRANTED"
            );

            Serial.println(
                "Relay: HIGH"
            );

            Serial.println(
                "Circuit: ON"
            );

        } else {

            Serial.println(
                "Access: WAITING FOR RFID"
            );

            Serial.println(
                "Relay: LOW"
            );

            Serial.println(
                "Circuit: OFF"
            );
        }

    } else {

        Serial.println(
            "Reservation: NONE"
        );

        Serial.println(
            "State: UNUSED"
        );

        Serial.println(
            "Relay: HIGH"
        );

        Serial.println(
            "Circuit: ON"
        );
    }


    Serial.println();

    Serial.println(
        "================================================"
    );
}


// ============================================================
//                    CHECK RESERVATIONS
// ============================================================

void checkReservations() {

    if (
        millis() - lastReservationCheck <
        RESERVATION_INTERVAL
    ) {

        return;
    }

    lastReservationCheck =
        millis();


    // --------------------------------------------------------
    // WiFi check
    // --------------------------------------------------------

    if (
        WiFi.status() != WL_CONNECTED
    ) {

        Serial.println(
            "[RESERVATION] WiFi not connected."
        );

        return;
    }


    String url =
        getReservationURL();


    Serial.println();

    Serial.println(
        "################################################"
    );

    Serial.println(
        "[RESERVATION] CHECKING BACKEND"
    );

    Serial.println(
        "################################################"
    );

    Serial.print(
        "[RESERVATION] GET "
    );

    Serial.println(
        url
    );


    // --------------------------------------------------------
    // HTTP
    // --------------------------------------------------------

    HTTPClient http;

    http.begin(url);

    int httpCode =
        http.GET();


    if (
        httpCode <= 0
    ) {

        Serial.println();

        Serial.println(
            "[RESERVATION] SERVER CONNECTION FAILED"
        );

        Serial.print(
            "[RESERVATION] Error: "
        );

        Serial.println(
            http.errorToString(
                httpCode
            )
        );

        http.end();

        return;
    }


    Serial.print(
        "[RESERVATION] HTTP STATUS: "
    );

    Serial.println(
        httpCode
    );


    String response =
        http.getString();

    http.end();


    // --------------------------------------------------------
    // Response
    // --------------------------------------------------------

    Serial.println();

    Serial.println(
        "[RESERVATION] RESPONSE RECEIVED"
    );

    Serial.println(
        "------------------------------------------------"
    );

    Serial.println(
        response
    );

    Serial.println(
        "------------------------------------------------"
    );


    // --------------------------------------------------------
    // Parse
    // --------------------------------------------------------

    DynamicJsonDocument doc(
        12000
    );

    DeserializationError error =
        deserializeJson(
            doc,
            response
        );


    if (error) {

        Serial.print(
            "[RESERVATION] JSON PARSE ERROR: "
        );

        Serial.println(
            error.c_str()
        );

        return;
    }


    bool success =
        doc["success"] | false;


    if (!success) {

        Serial.println(
            "[RESERVATION] Backend returned success=false."
        );

        return;
    }


    Serial.println(
        "[RESERVATION] JSON PARSED SUCCESSFULLY."
    );


    // --------------------------------------------------------
    // Active reservations
    // --------------------------------------------------------

    JsonArray reservations =
        doc["activeReservations"];


    int reservationCount =
        reservations.size();


    Serial.print(
        "[RESERVATION] ACTIVE RESERVATIONS: "
    );

    Serial.println(
        reservationCount
    );


    // ========================================================
    // Temporary reservation information
    // ========================================================

    bool foundPort1 = false;

    bool foundPort2 = false;


    String newPort1UserId = "";

    String newPort1ReservationId = "";

    String newPort1ExpiresAt = "";


    String newPort2UserId = "";

    String newPort2ReservationId = "";

    String newPort2ExpiresAt = "";


    // ========================================================
    // PROCESS RESERVATIONS
    // ========================================================

    for (
        JsonObject reservation :
        reservations
    ) {


        int portNumber =
            reservation["portNumber"] | -1;


        String reservationId =
            reservation["reservationId"]
                .as<String>();


        String userId =
            reservation["userId"]
                .as<String>();


        String chargerType =
            reservation["chargerType"]
                .as<String>();


        String reservedAt =
            reservation["reservedAt"]
                .as<String>();


        String expiresAt =
            reservation["expiresAt"]
                .as<String>();


        Serial.println();

        Serial.println(
            "------------------------------------------------"
        );

        Serial.println(
            "[RESERVATION] RESERVATION RECEIVED"
        );


        Serial.print(
            "[RESERVATION] Port Number: "
        );

        Serial.println(
            portNumber
        );


        Serial.print(
            "[RESERVATION] Charger Type: "
        );

        Serial.println(
            chargerType
        );


        Serial.print(
            "[RESERVATION] Reservation ID: "
        );

        Serial.println(
            reservationId
        );


        Serial.print(
            "[RESERVATION] User ID: "
        );

        Serial.println(
            userId
        );


        Serial.print(
            "[RESERVATION] Reserved At: "
        );

        Serial.println(
            reservedAt
        );


        Serial.print(
            "[RESERVATION] Expires At: "
        );

        Serial.println(
            expiresAt
        );


        // ====================================================
        // PHYSICAL PORT 1
        // ====================================================

        if (
            portNumber == PORT1_NUMBER &&
            chargerType == PORT1_TYPE
        ) {

            foundPort1 = true;

            newPort1UserId =
                userId;

            newPort1ReservationId =
                reservationId;

            newPort1ExpiresAt =
                expiresAt;


            Serial.println();

            Serial.println(
                "[RESERVATION] >>> PORT 1 MATCH"
            );

            Serial.println(
                "[RESERVATION] >>> TYPE1"
            );
        }


        // ====================================================
        // PHYSICAL PORT 2
        // ====================================================

        else if (
            portNumber == PORT2_NUMBER &&
            chargerType == PORT2_TYPE
        ) {

            foundPort2 = true;

            newPort2UserId =
                userId;

            newPort2ReservationId =
                reservationId;

            newPort2ExpiresAt =
                expiresAt;


            Serial.println();

            Serial.println(
                "[RESERVATION] >>> PORT 2 MATCH"
            );

            Serial.println(
                "[RESERVATION] >>> TYPE2"
            );
        }


        // ====================================================
        // Other ports
        // ====================================================

        else {

            Serial.println();

            Serial.println(
                "[RESERVATION] Reservation is for another"
            );

            Serial.println(
                "[RESERVATION] port/type. Ignoring."
            );
        }
    }


    // ========================================================
    // PORT 1 UPDATE
    // ========================================================

    if (foundPort1) {


        bool newReservation =
            !port1Reserved ||
            port1ReservationId !=
            newPort1ReservationId;


        if (newReservation) {

            Serial.println();

            Serial.println(
                "################################################"
            );

            Serial.println(
                "[PORT 1] NEW RESERVATION"
            );

            Serial.println(
                "################################################"
            );


            Serial.print(
                "[PORT 1] User ID: "
            );

            Serial.println(
                newPort1UserId
            );


            Serial.print(
                "[PORT 1] Reservation ID: "
            );

            Serial.println(
                newPort1ReservationId
            );


            Serial.println(
                "[PORT 1] Circuit will be DISCONNECTED."
            );


            port1AccessGranted =
                false;
        }


        port1Reserved = true;

        port1UserId =
            newPort1UserId;

        port1ReservationId =
            newPort1ReservationId;

        port1ExpiresAt =
            newPort1ExpiresAt;


        // ----------------------------------------------------
        // Reserved and waiting for RFID
        // ----------------------------------------------------

        if (
            !port1AccessGranted
        ) {

            turnPort1Off();
        }
    }


    else {

        if (
            port1Reserved
        ) {

            Serial.println();

            Serial.println(
                "[PORT 1] RESERVATION NO LONGER ACTIVE"
            );

            Serial.println(
                "[PORT 1] Circuit returning ON."
            );
        }


        clearPort1Reservation();
    }


    // ========================================================
    // PORT 2 UPDATE
    // ========================================================

    if (foundPort2) {


        bool newReservation =
            !port2Reserved ||
            port2ReservationId !=
            newPort2ReservationId;


        if (newReservation) {

            Serial.println();

            Serial.println(
                "################################################"
            );

            Serial.println(
                "[PORT 2] NEW RESERVATION"
            );

            Serial.println(
                "################################################"
            );


            Serial.print(
                "[PORT 2] User ID: "
            );

            Serial.println(
                newPort2UserId
            );


            Serial.print(
                "[PORT 2] Reservation ID: "
            );

            Serial.println(
                newPort2ReservationId
            );


            Serial.println(
                "[PORT 2] Circuit will be DISCONNECTED."
            );


            port2AccessGranted =
                false;
        }


        port2Reserved = true;

        port2UserId =
            newPort2UserId;

        port2ReservationId =
            newPort2ReservationId;

        port2ExpiresAt =
            newPort2ExpiresAt;


        if (
            !port2AccessGranted
        ) {

            turnPort2Off();
        }
    }


    else {

        if (
            port2Reserved
        ) {

            Serial.println();

            Serial.println(
                "[PORT 2] RESERVATION NO LONGER ACTIVE"
            );

            Serial.println(
                "[PORT 2] Circuit returning ON."
            );
        }


        clearPort2Reservation();
    }


    Serial.println();

    Serial.println(
        "[RESERVATION] CHECK COMPLETE."
    );


    printPortStatus();
}


// ============================================================
//                    READ RFID USER ID
// ============================================================
//
// RFID content:
//
// {"id":"6a05ece183da679b895d67a7"}
//
// ============================================================

String readRFIDUserId() {

    String jsonString = "";


    // ========================================================
    // Read blocks
    // ========================================================

    for (
        byte blockIndex = 0;
        blockIndex < sizeof(RFID_BLOCKS);
        blockIndex++
    ) {


        byte block =
            RFID_BLOCKS[blockIndex];


        MFRC522::StatusCode status;


        // ----------------------------------------------------
        // Authenticate
        // ----------------------------------------------------

        status =
            rfid.PCD_Authenticate(
                MFRC522::PICC_CMD_MF_AUTH_KEY_A,
                block,
                &key,
                &(rfid.uid)
            );


        if (
            status !=
            MFRC522::STATUS_OK
        ) {

            Serial.print(
                "[RFID] Authentication failed on block "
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


        // ----------------------------------------------------
        // Read block
        // ----------------------------------------------------

        byte buffer[18];

        byte bufferSize =
            sizeof(buffer);


        status =
            rfid.MIFARE_Read(
                block,
                buffer,
                &bufferSize
            );


        if (
            status !=
            MFRC522::STATUS_OK
        ) {

            Serial.print(
                "[RFID] Read failed on block "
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


        // ----------------------------------------------------
        // Add bytes to JSON string
        // ----------------------------------------------------

        for (
            byte i = 0;
            i < 16;
            i++
        ) {

            if (
                buffer[i] != 0
            ) {

                jsonString +=
                    (char)buffer[i];
            }
        }
    }


    Serial.println();

    Serial.println(
        "[RFID] DATA READ FROM TAG:"
    );

    Serial.println(
        jsonString
    );


    // ========================================================
    // Parse JSON
    // ========================================================

    DynamicJsonDocument doc(
        500
    );


    DeserializationError error =
        deserializeJson(
            doc,
            jsonString
        );


    if (error) {

        Serial.print(
            "[RFID] JSON PARSE ERROR: "
        );

        Serial.println(
            error.c_str()
        );

        return "";
    }


    String userId =
        doc["id"].as<String>();


    if (
        userId.length() == 0
    ) {

        Serial.println(
            "[RFID] ERROR: No 'id' field."
        );

        return "";
    }


    return userId;
}


// ============================================================
//                    RFID SCAN
// ============================================================

void checkRFID() {

    if (
        millis() - lastRFIDScan <
        RFID_COOLDOWN
    ) {

        return;
    }


    // --------------------------------------------------------
    // Check card
    // --------------------------------------------------------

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


    lastRFIDScan =
        millis();


    Serial.println();

    Serial.println(
        "################################################"
    );

    Serial.println(
        "[RFID] TAG DETECTED"
    );

    Serial.println(
        "################################################"
    );


    // ========================================================
    // UID
    // ========================================================

    Serial.print(
        "[RFID] UID: "
    );


    for (
        byte i = 0;
        i < rfid.uid.size;
        i++
    ) {

        if (
            rfid.uid.uidByte[i] < 0x10
        ) {

            Serial.print(
                "0"
            );
        }


        Serial.print(
            rfid.uid.uidByte[i],
            HEX
        );


        if (
            i < rfid.uid.size - 1
        ) {

            Serial.print(
                ":"
            );
        }
    }


    Serial.println();


    // ========================================================
    // Read user ID
    // ========================================================

    String scannedUserId =
        readRFIDUserId();


    if (
        scannedUserId.length() == 0
    ) {

        Serial.println();

        Serial.println(
            "[RFID] USER ID READ FAILED."
        );

        Serial.println(
            "[RFID] ACCESS DENIED."
        );


        rfid.PICC_HaltA();

        rfid.PCD_StopCrypto1();

        return;
    }


    Serial.println();

    Serial.println(
        "[RFID] USER ID READ SUCCESSFULLY."
    );


    Serial.print(
        "[RFID] SCANNED USER ID: "
    );

    Serial.println(
        scannedUserId
    );


    // ========================================================
    // CHECK PORT 1
    // ========================================================

    if (
        port1Reserved
    ) {

        Serial.println();

        Serial.println(
            "[RFID] Checking PORT 1..."
        );


        Serial.print(
            "[RFID] PORT 1 reserved user: "
        );

        Serial.println(
            port1UserId
        );


        if (
            scannedUserId.equals(
                port1UserId
            )
        ) {

            // ------------------------------------------------
            // VALID PORT 1 USER
            // ------------------------------------------------

            Serial.println();

            Serial.println(
                "************************************************"
            );

            Serial.println(
                "[RFID] VALIDATION SUCCESS"
            );

            Serial.println(
                "[RFID] USER MATCHED PORT 1"
            );

            Serial.println(
                "[RFID] PORT 1 / TYPE1"
            );

            Serial.println(
                "[RFID] ACCESS GRANTED"
            );

            Serial.println(
                "[RFID] TURNING PORT 1 CIRCUIT ON"
            );

            Serial.println(
                "[RFID] Relay 1: LOW -> HIGH"
            );


            port1AccessGranted =
                true;


            turnPort1On();


            Serial.println(
                "[PORT 1] OPEN / ACTIVE"
            );

            Serial.println(
                "************************************************"
            );


            rfid.PICC_HaltA();

            rfid.PCD_StopCrypto1();

            return;
        }


        else {

            Serial.println(
                "[RFID] User does not match PORT 1."
            );
        }
    }


    // ========================================================
    // CHECK PORT 2
    // ========================================================

    if (
        port2Reserved
    ) {

        Serial.println();

        Serial.println(
            "[RFID] Checking PORT 2..."
        );


        Serial.print(
            "[RFID] PORT 2 reserved user: "
        );

        Serial.println(
            port2UserId
        );


        if (
            scannedUserId.equals(
                port2UserId
            )
        ) {

            // ------------------------------------------------
            // VALID PORT 2 USER
            // ------------------------------------------------

            Serial.println();

            Serial.println(
                "************************************************"
            );

            Serial.println(
                "[RFID] VALIDATION SUCCESS"
            );

            Serial.println(
                "[RFID] USER MATCHED PORT 2"
            );

            Serial.println(
                "[RFID] PORT 2 / TYPE2"
            );

            Serial.println(
                "[RFID] ACCESS GRANTED"
            );

            Serial.println(
                "[RFID] TURNING PORT 2 CIRCUIT ON"
            );

            Serial.println(
                "[RFID] Relay 2: LOW -> HIGH"
            );


            port2AccessGranted =
                true;


            turnPort2On();


            Serial.println(
                "[PORT 2] OPEN / ACTIVE"
            );

            Serial.println(
                "************************************************"
            );


            rfid.PICC_HaltA();

            rfid.PCD_StopCrypto1();

            return;
        }


        else {

            Serial.println(
                "[RFID] User does not match PORT 2."
            );
        }
    }


    // ========================================================
    // INVALID RFID
    // ========================================================

    Serial.println();

    Serial.println(
        "************************************************"
    );

    Serial.println(
        "[RFID] VALIDATION FAILED"
    );

    Serial.println(
        "[RFID] ACCESS DENIED"
    );

    Serial.println(
        "[RFID] RFID USER DOES NOT MATCH"
    );


    if (
        port1Reserved
    ) {

        Serial.println(
            "[PORT 1] RESERVED -> CIRCUIT REMAINS OFF"
        );
    }


    if (
        port2Reserved
    ) {

        Serial.println(
            "[PORT 2] RESERVED -> CIRCUIT REMAINS OFF"
        );
    }


    Serial.println(
        "************************************************"
    );


    rfid.PICC_HaltA();

    rfid.PCD_StopCrypto1();
}


// ============================================================
//                    RFID INITIALIZATION
// ============================================================

void setupRFID() {

    Serial.println();

    Serial.println(
        "[RFID] Initializing RC522..."
    );


    // Default MIFARE Classic Key A

    for (
        byte i = 0;
        i < 6;
        i++
    ) {

        key.keyByte[i] =
            0xFF;
    }


    // ESP32 VSPI

    SPI.begin(
        18,  // SCK
        19,  // MISO
        23,  // MOSI
        RFID_SS_PIN
    );


    rfid.PCD_Init();


    delay(100);


    Serial.println(
        "[RFID] RC522 READY."
    );
}


// ============================================================
//                    SETUP
// ============================================================

void setup() {

    Serial.begin(
        115200
    );


    delay(1000);


    Serial.println();

    Serial.println();

    Serial.println(
        "################################################"
    );

    Serial.println(
        "       ESP32 RFID CHARGING STATION"
    );

    Serial.println(
        "################################################"
    );


    // ========================================================
    // PORT CONFIG
    // ========================================================

    Serial.println();

    Serial.println(
        "[CONFIG] PORT 1 = TYPE1"
    );

    Serial.println(
        "[CONFIG] PORT 2 = TYPE2"
    );


    // ========================================================
    // RELAY CONFIG
    // ========================================================

    Serial.println();

    Serial.println(
        "[CONFIG] RELAY 1 = GPIO 26"
    );

    Serial.println(
        "[CONFIG] RELAY 2 = GPIO 27"
    );


    Serial.println();

    Serial.println(
        "[CONFIG] UNUSED PORT = RELAY HIGH"
    );

    Serial.println(
        "[CONFIG] RESERVED PORT = RELAY LOW"
    );

    Serial.println(
        "[CONFIG] VALID RFID = RELAY HIGH"
    );


    // ========================================================
    // RELAY INITIALIZATION
    // ========================================================

    pinMode(
        PORT1_RELAY_PIN,
        OUTPUT
    );

    pinMode(
        PORT2_RELAY_PIN,
        OUTPUT
    );


    // ========================================================
    // IMPORTANT:
    //
    // BOTH PORTS START UNUSED.
    //
    // Therefore both relays start HIGH.
    // ========================================================

    digitalWrite(
        PORT1_RELAY_PIN,
        RELAY_ON
    );

    digitalWrite(
        PORT2_RELAY_PIN,
        RELAY_ON );


    port1Reserved = false;

    port2Reserved = false;

    port1AccessGranted = false;

    port2AccessGranted = false;


    Serial.println();

    Serial.println(
        "[PORT 1] STARTUP = UNUSED"
    );

    Serial.println(
        "[PORT 1] RELAY = HIGH"
    );

    Serial.println(
        "[PORT 1] CIRCUIT = ON"
    );


    Serial.println();

    Serial.println(
        "[PORT 2] STARTUP = UNUSED"
    );

    Serial.println(
        "[PORT 2] RELAY = HIGH"
    );

    Serial.println(
        "[PORT 2] CIRCUIT = ON"
    );


    // ========================================================
    // RFID
    // ========================================================

    setupRFID();


    // ========================================================
    // WIFI
    // ========================================================

    connectWiFi();


    // ========================================================
    // API CONFIG
    // ========================================================

    Serial.println();

    Serial.println(
        "[CONFIG] STATION ID:"
    );

    Serial.println(
        STATION_ID
    );


    Serial.println();

    Serial.println(
        "[CONFIG] RESERVATION API:"
    );

    Serial.println(
        getReservationURL()
    );


    Serial.println();

    Serial.println(
        "[CONFIG] BACKEND POLLING = 5 SECONDS"
    );

    Serial.println(
        "[CONFIG] ACS712 = NOT CONNECTED"
    );


    Serial.println();

    Serial.println(
        "################################################"
    );

    Serial.println(
        "                SYSTEM READY"
    );

    Serial.println(
        "################################################"
    );


    printPortStatus();
}


// ============================================================
//                    MAIN LOOP
// ============================================================

void loop() {

    // --------------------------------------------------------
    // Maintain WiFi
    // --------------------------------------------------------

    if (
        WiFi.status() != WL_CONNECTED
    ) {

        connectWiFi();
    }


    // --------------------------------------------------------
    // Check backend every 5 seconds
    // --------------------------------------------------------

    checkReservations();


    // --------------------------------------------------------
    // Continuously monitor RFID
    // --------------------------------------------------------

    checkRFID();


    // --------------------------------------------------------
    // Small delay so ESP32 is not completely busy
    // --------------------------------------------------------

    delay(2);
}