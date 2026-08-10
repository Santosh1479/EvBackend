// MongoDB Playground
// Use Ctrl+Space inside a snippet or a string literal to trigger completions.

// The current database to use.
use('test');

// Create a new document in the collection.
db.getCollection('chargingstations').insertOne({
    {
  "_id": {
    "$oid": "68bfe3cb4939f7e3e2820c77"
  },
  "name": "Indranagar",
  "__v": 0,
  "latitude": 12.971598,
  "longitude": 77.594566,
  "portsAvailable": 8,
  "portTypes": {
    "type1": {
      "total": 4,
      "available": 3
    },
    "type2": {
      "total": 6,
      "available": 3
    },
    "ccs": {
      "total": 2,
      "available": 1
    },
    "chademo": {
      "total": 2,
      "available": 0
    }
  },
  "updatedAt": {
    "$date": "2026-05-14T15:36:55.074Z"
  }
}

});
