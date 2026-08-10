#include <SPI.h>
#include <MFRC522.h>

#define SS_PIN  5
#define RST_PIN 22

MFRC522 rfid(SS_PIN, RST_PIN);

// Your JSON payload
const char* jsonPayload = "{\"id\":\"6a05ece183da679b895d67a7\"}";

// MIFARE Classic data blocks.
// Do NOT use block 0 or sector trailer blocks.
byte dataBlocks[] = {4, 5, 6};

MFRC522::MIFARE_Key key;

void setup() {
  Serial.begin(115200);
  delay(1000);

  // Default MIFARE Classic key: FF FF FF FF FF FF
  for (byte i = 0; i < 6; i++) {
    key.keyByte[i] = 0xFF;
  }

  // ESP32 VSPI pins
  SPI.begin(18, 19, 23, SS_PIN);

  rfid.PCD_Init();
  delay(100);

  Serial.println();
  Serial.println("MFRC522 JSON WRITER");
  Serial.println("-------------------");
  Serial.println("Payload:");
  Serial.println(jsonPayload);
  Serial.println();
  Serial.println("Place your RFID tag on the reader...");
}

void loop() {

  // Look for a new card
  if (!rfid.PICC_IsNewCardPresent()) {
    delay(100);
    return;
  }

  // Select the card
  if (!rfid.PICC_ReadCardSerial()) {
    delay(100);
    return;
  }

  Serial.println();
  Serial.println("Tag detected!");

  // Show UID
  Serial.print("UID: ");

  for (byte i = 0; i < rfid.uid.size; i++) {
    if (rfid.uid.uidByte[i] < 0x10)
      Serial.print("0");

    Serial.print(rfid.uid.uidByte[i], HEX);
  }

  Serial.println();

  // Check card type
  MFRC522::PICC_Type cardType =
      rfid.PICC_GetType(rfid.uid.sak);

  Serial.print("Card type: ");
  Serial.println(rfid.PICC_GetTypeName(cardType));

  // Make sure this is MIFARE Classic
  if (cardType != MFRC522::PICC_TYPE_MIFARE_MINI &&
      cardType != MFRC522::PICC_TYPE_MIFARE_1K &&
      cardType != MFRC522::PICC_TYPE_MIFARE_4K) {

    Serial.println("ERROR: This example requires a MIFARE Classic tag.");

    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();

    delay(2000);
    return;
  }

  // Convert JSON string into bytes
  const byte* payload =
      (const byte*)jsonPayload;

  size_t payloadLength =
      strlen(jsonPayload);

  Serial.print("JSON length: ");
  Serial.print(payloadLength);
  Serial.println(" bytes");

  // Maximum storage using our three blocks
  const size_t maxBytes =
      sizeof(dataBlocks) * 16;

  if (payloadLength > maxBytes) {
    Serial.println("ERROR: JSON is too large.");
    return;
  }

  bool success = true;
  size_t offset = 0;

  // Write the JSON across the data blocks
  for (byte b = 0; b < sizeof(dataBlocks); b++) {

    byte block = dataBlocks[b];

    byte buffer[16];

    // Fill unused bytes with 0
    memset(buffer, 0, sizeof(buffer));

    // Copy up to 16 bytes
    for (byte i = 0;
         i < 16 && offset < payloadLength;
         i++) {

      buffer[i] = payload[offset++];
    }

    Serial.print("Writing block ");
    Serial.print(block);
    Serial.println("...");

    // Authenticate the block
    MFRC522::StatusCode status;

    status = rfid.PCD_Authenticate(
        MFRC522::PICC_CMD_MF_AUTH_KEY_A,
        block,
        &key,
        &(rfid.uid)
    );

    if (status != MFRC522::STATUS_OK) {
      Serial.print("Authentication failed: ");
      Serial.println(rfid.GetStatusCodeName(status));

      success = false;
      break;
    }

    // Write 16 bytes
    status = rfid.MIFARE_Write(
        block,
        buffer,
        16
    );

    if (status != MFRC522::STATUS_OK) {
      Serial.print("Write failed: ");
      Serial.println(rfid.GetStatusCodeName(status));

      success = false;
      break;
    }

    Serial.println("OK");
  }

  if (success) {
    Serial.println();
    Serial.println("====================");
    Serial.println("WRITE SUCCESS!");
    Serial.println("====================");
    Serial.println("JSON stored on RFID:");
    Serial.println(jsonPayload);
  } else {
    Serial.println();
    Serial.println("WRITE FAILED!");
  }

  // Stop communication with tag
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();

  Serial.println();
  Serial.println("Remove tag, then place it again to write another.");
  Serial.println();

  delay(3000);
}