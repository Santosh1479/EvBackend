// ...existing code...
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "remixicon/fonts/remixicon.css";
import LocationSearchPanel from "../components/LocationSearchPanel";

const Home = () => {
  const navigate = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [micOn, setMicOn] = useState(false);
  const [profile, setProfile] = useState(null);
  const panelRef = useRef(null);
  const searchButtonRef = useRef(null);
  const recognitionRef = useRef(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || localStorage.getItem("authToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchSubscriptionStatus = async () => {
    try {
      const response = await axios.get("http://localhost:3000/subscription/status", {
        headers: getAuthHeaders(),
      });
      setSubscriptionStatus(response.data.subscription || null);
    } catch (error) {
      console.error("Error fetching subscription status:", error);
    }
  };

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
        recognition.start();
      }
    };
  };

  const refreshProfile = async () => {
    const token = localStorage.getItem("token") || localStorage.getItem("authToken");
    if (!token) return;

    try {
      const response = await axios.get("http://localhost:3000/users/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setProfile(response.data);
    } catch (error) {
      console.error("Error refreshing profile:", error);
    }
  };

  useEffect(() => {
    requestMicrophonePermission();
    initializeRecognition();

    const token = localStorage.getItem("token") || localStorage.getItem("authToken");
    if (token) {
      const loadProfile = async () => {
        try {
          const response = await axios.get("http://localhost:3000/users/profile", {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          setProfile(response.data);
          await fetchSubscriptionStatus();
        } catch (error) {
          console.error("Error loading profile:", error);
        }
      };

      loadProfile();
      const intervalId = setInterval(() => {
        refreshProfile();
      }, 15000);

      return () => {
        clearInterval(intervalId);
      };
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
          maximumAge: 5000,
          timeout: 20000,
        }
      );
    } else {
      console.error("Geolocation is not supported by this browser.");
      alert("Geolocation is not supported by your browser.");
    }
  };

  return (
    <div className="relative min-h-screen">
      <div className="absolute right-4 top-2 z-30">
        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="relative z-20 flex h-12 w-12 flex-col items-center justify-center gap-1.5 rounded-full bg-red-700 text-white shadow-lg"
            aria-label="Open menu"
          >
            <span className="block h-0.5 w-6 rounded bg-white" />
            <span className="block h-0.5 w-6 rounded bg-white" />
            <span className="block h-0.5 w-6 rounded bg-white" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-14 w-72 rounded-2xl border border-red-200 bg-white p-3 shadow-2xl">
              <div className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-900">
                <p className="font-semibold">Subscription</p>
                {subscriptionStatus?.isSubscribed ? (
                  <p>
                    Active: <span className="font-bold uppercase">{subscriptionStatus.plan}</span>
                  </p>
                ) : (
                  <p>No active plan. Please subscribe.</p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/home/reservation-history");
                }}
                className="mb-2 flex w-full items-center justify-between rounded-xl bg-gray-100 px-4 py-3 text-left font-medium text-gray-900"
              >
                <span>Reservation history</span>
                <i className="ri-history-line text-lg" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  navigate("/home/subscribe");
                }}
                className="flex w-full items-center justify-between rounded-xl bg-red-600 px-4 py-3 text-left font-medium text-white"
              >
                <span>Subscribe to app</span>
                <i className="ri-coupon-3-line text-lg" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex h-2/7 items-center justify-between bg-red-600 pl-4">
        <ul className="flex gap-4">
          <img className="w-20 rounded-3xl" src="/icons/logo.png" alt="logo" />
        </ul>
      </div>

      {profile?.reservation?.status === "active" && new Date(profile.reservation.expiresAt) > new Date() && (
        <div className="border-l-4 border-yellow-500 bg-yellow-100 p-4 text-sm text-yellow-900">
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
          <p className="mt-2 text-red-700">
            You cannot make another reservation until this expires.
          </p>
        </div>
      )}

      <div className="flex h-screen items-center justify-center bg-[url(https://pbs.twimg.com/media/Gg3YpqFaMAAn58B?format=jpg&name=large)] bg-opacity-55 object-contain">
        <div className="float flex h-2/5 w-4/5 flex-col items-center gap-4 rounded-3xl bg-red-600 text-center text-white">
          <span className="gap-0 pt-3 font-bold">
            <p className="search">Search a Charging Station</p>
            <p className="search">nearby!!!...</p>
          </span>
          <img className="w-2/5" src="/icons/location.png" alt="Location" />
          <button
            ref={searchButtonRef}
            onClick={() => {
              getUserLocation();
            }}
            className="search mb-3 h-1/5 w-3/5 rounded-xl bg-white text-3xl font-bold text-black"
          >
            SEARCH
          </button>
        </div>
      </div>

      <div className="container mx-auto text-sm">
        <div className="flex h-3/7 w-full justify-center bg-black p-3 text-center">
          <p className="pt-4 text-sm text-white">trademark registered</p>
        </div>
      </div>

      <div
        ref={panelRef}
        className="fixed bottom-0 z-10 h-1/2 w-full translate-y-full overflow-y-auto rounded-tl-3xl rounded-tr-3xl border-y-2 border-black bg-red-600 px-3 py-3"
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