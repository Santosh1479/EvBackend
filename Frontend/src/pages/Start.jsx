import React from 'react'
import { Link } from 'react-router-dom'

const Start = () => {
  const callStationEndpoint = async () => {
    try {
      const response = await fetch('http://localhost:3000/maps/get-station/68bfe3cb4939f7e3e2820c77');
      const data = await response.json();
      console.log('Station endpoint response:', data);
    } catch (error) {
      console.error('Station endpoint error:', error);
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
              Test station endpoint
            </button>
        </div>
    </div>
  )
}

export default Start