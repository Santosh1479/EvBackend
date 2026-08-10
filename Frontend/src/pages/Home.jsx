// ...existing code...
import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import gsap from "gsap";
import { jwtDecode } from "jwt-decode";
import { useGSAP } from "@gsap/react";
import "remixicon/fonts/remixicon.css";
import LocationSearchPanel from "../components/LocationSearchPanel";

const Home = () => {
  const [panelOpen, setPanelOpen] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [micOn, setMicOn] = useState(false);
  const [profile, setProfile] = useState(null);
  const panelRef = useRef(null);
  const searchButtonRef = useRef(null);
  const recognitionRef = useRef(null);

  useGSAP(
    function () {
      if (panelOpen) {
        gsap.to(panelRef.current, {
          height: "50%",
          transform: "translateY(0)",
        });
      } else {
        gsap.to(panelRef.current, {
          transform: "translateY(100%)",
        });
      }
    },
    [panelOpen]
  );

  const requestMicrophonePermission = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log("Microphone permission granted");
      setMicOn(true);
    } catch (error) {
      console.error("Microphone permission denied", error);
    }
  };

  const sendVoiceCommand = async (command) => {
    try {
      const response = await axios.post("http://localhost:5000/classify", {
        text: command,
      });
      return response.data.category;
    } catch (error) {
      console.error("Error sending voice command", error);
      return null;
    }
  };

  const initializeRecognition = () => {
    const recognition = new (window.SpeechRecognition ||
      window.webkitSpeechRecognition)();
    recognitionRef.current = recognition;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    recognition.onresult = async (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript.trim();
      console.log(`Voice command: ${transcript}`);

      const category = await sendVoiceCommand(transcript);
      console.log(`Predicted category: ${category}`);

      if (category === "find_charging_station") {
        searchButtonRef.current.click();
        setMicOn(false);
      } else if (category === "unrecognized") {
        const utterance = new SpeechSynthesisUtterance("Sorry, I didn't understand that. Please try again.");
        window.speechSynthesis.speak(utterance);
      }
    };

    recognition.onend = () => {
      if (micOn) {
        recognition.start(); // Restart recognition if mic is on
      }
    };
  };

  useEffect(() => {
    requestMicrophonePermission();
    initializeRecognition();

    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (token) {
      axios
        .get('http://localhost:3000/users/profile', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        .then((response) => {
          setProfile(response.data);
        })
        .catch((error) => {
          console.error('Error loading profile:', error);
        });
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (micOn) {
      recognitionRef.current.start();
    } else {
      recognitionRef.current.stop();
    }
  }, [micOn]);

  const getUserLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };
          console.log(
            `User Location: ${location.latitude}, ${location.longitude}`
          );
          setUserLocation(location);
          setPanelOpen(true);
        },
        (error) => {
          console.error("Error getting user location:", error);
          alert(
            "Unable to retrieve your location. Please ensure location services are enabled."
          );
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000, // Cache the position for 5 seconds
          timeout: 20000, // Wait up to 20 seconds for a response
        }
      );
    } else {
      console.error("Geolocation is not supported by this browser.");
      alert("Geolocation is not supported by your browser.");
    }
  };

  return (
    <div className="relative">
      <div className="flex justify-between h-2/7 items-center pl-4 min-w-screen bg-red-600">
        <ul className="flex gap-4">
          <img className="w-20 rounded-3xl" src="/icons/logo.png" alt="logo" />
        </ul>
      </div>
      {profile?.reservation?.status === 'active' && new Date(profile.reservation.expiresAt) > new Date() && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 text-sm text-yellow-900">
          <p className="font-semibold">Active reservation</p>
          <p>
            You have an active reservation for <span className="font-semibold">{profile.reservation.chargerType}</span>.
            {profile.reservation.stationId?.name ? (
              <> Station: <span className="font-semibold">{profile.reservation.stationId.name}</span>.</>
            ) : (
              <> Station ID: <span className="font-semibold">{profile.reservation.stationId}</span>.</>
            )}
          </p>
          <p>
            Expires at: <span className="font-semibold">{new Date(profile.reservation.expiresAt).toLocaleString()}</span>
          </p>
          <p className="text-red-700 mt-2">
            You cannot make another reservation until this expires.
          </p>
        </div>
      )}
      <div className="h-screen object-contain bg-[url(https://pbs.twimg.com/media/Gg3YpqFaMAAn58B?format=jpg&name=large)] bg-opacity-55 flex justify-center items-center">
        <div className="float flex flex-col bg-red-600 h-2/5 w-4/5 text-white rounded-3xl text-center items-center gap-4">
          <span className="gap-0 font-bold pt-3">
            <p className="search">Search a Charging Station</p>
            <p className="search">nearby!!!...</p>
          </span>
          <img className="w-2/5" src="/icons/location.png" alt="Location" />
          <button
            ref={searchButtonRef}
            onClick={() => {
              getUserLocation();
            }}
            className="search bg-white font-bold text-3xl text-black w-3/5 h-1/5 mb-3 rounded-xl"
          >
            SEARCH
          </button>
        </div>
      </div>
      <div className="container text-sm mx-auto">
        <div className="bg-black p-3 w-full flex justify-center h-3/7 text-center">
          <p className="text-white text-sm pt-4">trademark registered</p>
        </div>
      </div>
      <div
        ref={panelRef}
        className="fixed w-full z-10 bottom-0 translate-y-full rounded-tl-3xl border-y-2 border-black rounded-tr-3xl bg-red-600 px-3 py-3 gap-3 overflow-y-auto h-1/2"
      >
        <LocationSearchPanel
          setPanelOpen={setPanelOpen}
          setSelect={(location) => console.log("Selected location:", location)}
          userLocation={userLocation}
          setMicOn={setMicOn}
        />
      </div>
    </div>
  );
};

export default Home;
// ...existing code...