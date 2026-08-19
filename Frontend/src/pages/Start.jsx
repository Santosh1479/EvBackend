import React from 'react'
import { Link } from 'react-router-dom'

const Start = () => {
  const callStationEndpoint = async () => {
    try {
      console.log("Testing station endpoint...");
      const response = await fetch('http://10.78.27.140:3000/maps/get-station/68bfe3cb4939f7e3e2820c77');
      
      if (!response.ok) {
        console.error(`API Error: ${response.status} ${response.statusText}`);
        alert(`API Error: ${response.status} ${response.statusText}`);
        return;
      }

      const data = await response.json();
      console.log('GET response:', data);
      alert(`Station loaded:\n\nName: ${data.name}\nPorts Available: ${data.portsAvailable}\nCoordinates: ${data.latitude}, ${data.longitude}`);
    } catch (error) {
      console.error('Station endpoint error:', error);
      alert(`Error: ${error.message}`);
    }
  };

  const testUpdateStation = async () => {
    try {
      const payload = {
        "stationId": "68bfe3cb4939f7e3e2820c77",
        "name": "Kormangala",
        "latitude": 12.934533,
        "longitude": 77.626579,
        "portsAvailable": 0,
        "portTypes": {
          "type1": {
            "total": 1,
            "available": 0,
            "locks": []
          },
          "type2": {
            "total": 1,
            "available": 0,
            "locks": []
          }
        },
        "ports": {
          "port1": {
            "portNumber": 1,
            "chargerType": "type1",
            "voltage": 2.5,
            "current": 0.1,
            "used": false,
            "available": true,
            "reserved": false
          },
          "port2": {
            "portNumber": 2,
            "chargerType": "type2",
            "voltage": 2.4,
            "current": 0.35,
            "used": true,
            "available": false,
            "reserved": false
          }
        }
      };

      console.log("Sending update payload:", payload);

      const response = await fetch('http://10.78.27.140:3000/maps/update-stations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        console.error(`Update failed: ${response.status}`);
        alert(`Update error: ${response.status}`);
        return;
      }

      const result = await response.json();
      console.log('Update response:', result);
      alert(`✅ Station updated!\n\nTotal ports: ${result.portsAvailable}\nType1: ${result.portTypes.type1.available}\nType2: ${result.portTypes.type2.available}`);
    } catch (error) {
      console.error('Update error:', error);
      alert(`Error: ${error.message}`);
    }
  };

  return (
    <div className='h-screen pt-9 bg-cover bg-bottom inver bg-[url(https://imgs.search.brave.com/0aNrhVMVuigTyJF2XgLASiqcvo0ZpPdB4xf4ILCA7Eg/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9pLnBp/bmltZy5jb20vb3Jp/Z2luYWxzLzA4Lzlh/L2RiLzA4OWFkYjEy/ZmIxOTM1ZDRlYzYz/YzM3ODJhOTU4MDYw/LmpwZw)]  w-full flex justify-between flex-col'>
    {/* <div className='h-screen pt-9 bg-cover bg-bottom inver bg-[url(https://imgs.search.brave.com/q3lCAKcc99V1dHl94m3iFHxArbk4-bb1mwX_lEEtzgc/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly90My5m/dGNkbi5uZXQvanBn/LzA2LzIwLzQ1Lzgw/LzM2MF9GXzYyMDQ1/ODAxOF9mOGg3dGg2/Q3FjYWNwcXpUcDBQ/SUFyRDdMTEd6V1JZ/VS5qcGc)]  w-full flex justify-between flex-col'> */}
    {/* <div className='h-screen pt-9 bg-cover bg-bottom inver bg-[url(https://imgs.search.brave.com/5dTBtaok35pZwrBpMOxNxsO8tIL17tOrQgIUaXXB5iw/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9ldmJv/eC5jb20vdXBsb2Fk/cy9hc3NldHMvY3Jv/cHMvRGVza3RvcC40/MGRmOWU5Ni50ZXN0/aW1vbmlhbHNfdHJv/bmlxX21vZHVsYXJf/bm9yd2F5LmpwZw)]  w-full flex justify-between flex-col'> */}
        <img className=' w-20 h-20 invert ml-9 font-bold rounded-full' src="/icons/logo2.png" alt="IMG" />
        <div className='bg-white py-3 px-3 pb-7 '>
            <h2 className='text-3xl font-bold text-center'>Get Started</h2>
            <Link to='/login' className='bg-red-600 flex items-center justify-center w-full text-white rounded-lg py-3 text-2xl mt-5'>Continue</Link>
            <button
              onClick={callStationEndpoint}
              className='mt-4 w-full rounded-lg bg-slate-800 px-4 py-3 text-white text-base font-semibold hover:bg-slate-900'
            >
              Test get station
            </button>
            <button
              onClick={testUpdateStation}
              className='mt-3 w-full rounded-lg bg-blue-600 px-4 py-3 text-white text-base font-semibold hover:bg-blue-700'
            >
              Test update station (like ESP32)
            </button>
        </div>
    </div>
  )
}

export default Start