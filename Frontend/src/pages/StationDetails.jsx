import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import "remixicon/fonts/remixicon.css";

const PORT_TYPE_META = [
  { key: "type1", label: "Type 1", image: "/icons/type1.jpg" },
  { key: "type2", label: "Type 2", image: "/icons/type2.jpg" },
  { key: "ccs", label: "CCS", image: "/icons/ccs.jpg" },
  { key: "chademo", label: "CHAdeMO", image: "/icons/chademo.jpg" },
];

const StationDetails = () => {
  const { stationId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [station, setStation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [selectedCharger, setSelectedCharger] = useState(null);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reservationLoading, setReservationLoading] = useState(false);
  const [reservationMessage, setReservationMessage] = useState(null);
  const [reservationSuccess, setReservationSuccess] = useState(null);
  const [reservationId, setReservationId] = useState(null);
  const [activeReservation, setActiveReservation] = useState(null);
  const [remainingTime, setRemainingTime] = useState(null);
  const [isExpired, setIsExpired] = useState(false);
  const [isManageMode, setIsManageMode] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371; // Earth's radius in km
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const getTravelMinutes = (distanceKm, speedKmh = 40) => {
    return (distanceKm / speedKmh) * 60;
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const originLat = params.get("originLat");
    const originLng = params.get("originLng");

    if (originLat && originLng) {
      setOrigin({ latitude: parseFloat(originLat), longitude: parseFloat(originLng) });
    }
  }, [location.search]);

  // Fetch active reservation from user profile
  const fetchUserReservation = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        console.log("⚠️ No token found - skipping reservation check");
        return;
      }

      console.log("📡 Fetching user profile for reservations...");
      const { data } = await axios.get(
        "http://localhost:3000/users/profile",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log("✅ User profile received:", data);

      if (data.reservation && data.reservation.status === "active") {
        const expiresAt = new Date(data.reservation.expiresAt);
        const now = new Date();
        
        if (expiresAt > now) {
          console.log("✅ Active reservation found:", data.reservation);
          setActiveReservation(data.reservation);
          setReservationId(data.reservation._id || data.reservation.reservationId);
          setIsExpired(false);
        } else {
          console.log("⏳ Reservation expired:", data.reservation);
          setActiveReservation(null);
          setIsExpired(true);
        }
      } else {
        console.log("ℹ️ No active reservation for user");
        setActiveReservation(null);
      }
    } catch (err) {
      console.error("❌ Error fetching user reservation:", err?.response?.data || err.message);
    }
  };

  useEffect(() => {
    fetchUserReservation();
  }, []);

  // Update countdown timer
  useEffect(() => {
    if (!activeReservation) return;

    const interval = setInterval(() => {
      const now = new Date();
      const expiresAt = new Date(activeReservation.expiresAt);
      const diff = expiresAt - now;

      if (diff <= 0) {
        setRemainingTime(0);
        setIsExpired(true);
        setActiveReservation(null);
      } else {
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        setRemainingTime({ minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeReservation]);

  useEffect(() => {
    const fetchStation = async () => {
      try {
        const token = localStorage.getItem("token");

        const config = {
          headers: {}
        };

        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        const { data } = await axios.get(
          `http://localhost:3000/maps/get-station/${stationId}`,
          config
        );

        console.log("Station data:", data);
        setStation(data);
        setError(null);
      } catch (err) {
        console.error("Error fetching station:", err);
        
        if (err.response?.status === 401) {
          try {
            const { data } = await axios.get(
              `http://localhost:3000/maps/get-station/${stationId}`
            );
            console.log("Station data:", data);
            setStation(data);
            setError(null);
            return;
          } catch (retryErr) {
            console.error("Retry failed:", retryErr);
          }
        }

        setError(err.response?.data?.message || "Unable to load station details.");
        setStation(null);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    };

    if (stationId) {
      fetchStation();

      const interval = setInterval(() => {
        fetchStation();
      }, 5000);

      return () => clearInterval(interval);
    }
  }, [stationId]);

  // Manual refresh function
  const handleRefreshStation = async () => {
    setIsRefreshing(true);
    try {
      const token = localStorage.getItem("token");
      const config = {
        headers: {}
      };
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // Add cache buster to force fresh data
      const timestamp = new Date().getTime();
      console.log(`🔄 Manual refresh for station: ${stationId} (timestamp: ${timestamp})`);
      const { data } = await axios.get(
        `http://localhost:3000/maps/get-station/${stationId}?t=${timestamp}`,
        config
      );

      console.log(`✅ Refreshed station data:`, data);
      console.log(`⏰ Updated at: ${data.updatedAt}`);
      setStation(data);
      setError(null);
    } catch (err) {
      console.error("❌ Refresh error:", err);
      setError("Failed to refresh station data");
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleConfirmReserve = async () => {
    if (!selectedCharger) {
      setReservationMessage("Please select a charger type first.");
      return;
    }

    setReservationLoading(true);
    setReservationMessage(null);

    try {
      const token = localStorage.getItem("token") || localStorage.getItem("authToken");
      const requestPayload = {
        stationId,
        chargerType: selectedCharger.key,
        reservedAt: new Date().toISOString(),
      };

      console.log(`📡 Making reservation request:`, requestPayload);

      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const { data } = await axios.post(
        "http://localhost:3000/reservation/reserve",
        requestPayload,
        { headers }
      );

      console.log(`✅ Reservation successful:`, data);

      setReservationSuccess({
        chargerType: selectedCharger.key,
        portNumber: data.reservation.portNumber,
      });
      setReservationId(data.reservation.reservationId);
      setActiveReservation({
        stationId: stationId,
        chargerType: selectedCharger.key,
        portNumber: data.reservation.portNumber,
        reservedAt: data.reservation.reservedAt,
        expiresAt: data.reservation.expiresAt,
        status: "active",
        _id: data.reservation.reservationId,
        reservationId: data.reservation.reservationId
      });
      setIsManageMode(true);
      setReservationMessage(data.message || "Port reserved successfully.");

      setStation((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        next.portTypes = {
          ...next.portTypes,
          [selectedCharger.key]: {
            ...next.portTypes[selectedCharger.key],
            available: Math.max(0, next.portTypes[selectedCharger.key].available - 1),
          },
        };
        next.portsAvailable = Math.max(0, (next.portsAvailable || 0) - 1);
        return next;
      });
    } catch (err) {
      console.error(`❌ Reservation error:`, err?.response?.data || err.message);
      const message =
        err.response?.data?.message || err.message || "Reservation failed";
      setReservationMessage(message);
    } finally {
      setReservationLoading(false);
    }
  };

  const handleCancelReservation = async (overrideReservationId) => {
    const id = overrideReservationId || reservationId || activeReservation?.reservationId || activeReservation?._id;
    if (!id) {
      console.warn("⚠️ No reservation ID found for cancellation");
      setReservationMessage("No reservation to cancel.");
      return;
    }

    try {
      setReservationLoading(true);
      const token = localStorage.getItem("token") || localStorage.getItem("authToken");
      
      console.log(`📡 Cancelling reservation:`, id);

      const { data } = await axios.post(
        "http://localhost:3000/reservation/cancel",
        { reservationId: id },
        {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
        }
      );

      console.log(`✅ Reservation cancelled:`, data);

      setReservationMessage(data.message || "Reservation cancelled.");
      setReservationSuccess(null);
      setReservationId(null);
      setActiveReservation(null);
      setRemainingTime(null);

      setStation((prev) => {
        if (!prev) return prev;
        const next = { ...prev };
        const typeKey = selectedCharger?.key || activeReservation?.chargerType;
        if (!typeKey) return next;
        next.portTypes = {
          ...next.portTypes,
          [typeKey]: {
            ...next.portTypes[typeKey],
            available: (next.portTypes[typeKey]?.available || 0) + 1,
          },
        };
        next.portsAvailable = (next.portsAvailable || 0) + 1;
        return next;
      });
    } catch (err) {
      console.error(`❌ Cancellation error:`, err?.response?.data || err.message);
      const message =
        err.response?.data?.message || err.message || "Cancel failed";
      setReservationMessage(message);
    } finally {
      setReservationLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Loading station details...</div>;
  }

  if (error) {
    return <div className="p-8 text-center text-red-600">{error}</div>;
  }

  if (!station) {
    return <div className="p-8 text-center">Station not found.</div>;
  }

  const distanceToStation = origin
    ? calculateDistanceKm(origin.latitude, origin.longitude, station.latitude, station.longitude)
    : null;
  const travelMinutes = distanceToStation ? getTravelMinutes(distanceToStation) : null;
  const isWithinReserveTime = travelMinutes ? travelMinutes <= 15 : true;

  return (
    <div className="min-h-screen bg-slate-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Show active reservation banner from server */}
        {activeReservation && !showReserveModal && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="font-bold text-amber-900">Active Reservation</h3>
                <div className="mt-2 text-sm text-amber-800 space-y-1">
                  <p>Station: {station?.name}</p>
                  <p>Charger: {activeReservation.chargerType} - Port #{activeReservation.portNumber}</p>
                  {remainingTime && (
                    <p className="font-semibold text-orange-700">
                      Time remaining: {remainingTime.minutes}:{remainingTime.seconds.toString().padStart(2, '0')}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setReservationSuccess({ 
                    chargerType: activeReservation.chargerType,
                    portNumber: activeReservation.portNumber
                  });
                  setSelectedCharger(PORT_TYPE_META.find(t => t.key === activeReservation.chargerType));
                  setIsManageMode(true);
                  setShowReserveModal(true);
                }}
                className="text-amber-600 hover:text-amber-900 font-semibold text-sm"
              >
                Manage →
              </button>
            </div>
          </div>
        )}

        <div className="rounded-3xl bg-white p-6 shadow-md">
          <div className="flex flex-col gap-4">
            <div>
              <h1 className="text-3xl font-bold">{station.name}</h1>
              {station.address && (
                <p className="text-sm text-gray-500">{station.address}</p>
              )}

              <p className="mt-2 text-sm text-gray-700">
                Total available ports: <span className="font-semibold">{station.portsAvailable ?? 0}</span>
              </p>
              <p className="mt-1 text-sm text-gray-700">
                Latitude: {station.latitude}, Longitude: {station.longitude}
              </p>
              {origin && (
                <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex flex-col gap-2 text-sm">
                    <div className="text-slate-700">
                      Distance to station: <span className="font-semibold">{distanceToStation.toFixed(2)} km</span>
                    </div>
                    <div className={travelMinutes > 15 ? 'text-red-600 font-semibold' : 'text-slate-700'}>
                      Estimated travel time: <span className="font-semibold">{travelMinutes.toFixed(0)} min</span>
                    </div>
                    {travelMinutes > 15 && (
                      <div className="text-red-600">You are more than 15 minutes away, reserving is disabled.</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {activeReservation && !isExpired && (
              <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                You already have an active reservation. Cancel it before reserving another port.
              </div>
            )}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {PORT_TYPE_META.map((type) => {
                const portStats = station.portTypes?.[type.key] || { total: 0, available: 0 };
                const isReserved = activeReservation?.stationId?.toString?.() === stationId && activeReservation?.chargerType === type.key && !isExpired;
                const isClickable = portStats.available >= 1;
                const isTooFar = origin && travelMinutes > 15;
                const hasActiveReservation = activeReservation && !isExpired;
                const canReserve = !hasActiveReservation && isClickable && !isTooFar;

                return (
                  <div
                    key={type.key}
                    onClick={() => {
                      if (canReserve) {
                        setSelectedCharger(type);
                        setReservationMessage(null);
                        setReservationSuccess(null);
                        setShowReserveModal(true);
                      }
                    }}
                    className={`flex items-center gap-4 rounded-2xl border p-4 transition ${canReserve ? 'cursor-pointer border-blue-300 bg-white hover:border-blue-500 hover:bg-blue-50' : 'cursor-not-allowed border-slate-200 bg-slate-100'} `}
                  >
                    <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-3xl bg-slate-100 relative">
                      <img
                        className="h-full w-full object-cover"
                        src={type.image}
                        alt={type.label}
                        onError={(e) => {
                          e.currentTarget.src = "/icons/placeholder.png";
                        }}
                      />
                      {isReserved && (
                        <div className="absolute inset-0 flex items-end justify-center bg-black/35 p-1">
                          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-800">
                            {type.label} • Port {activeReservation?.portNumber || 2}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-lg font-semibold">{isReserved ? 'Reserved - ' : ''}{type.label}</p>
                        {isReserved && (
                          <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">
                            Reserved by you
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">Available: {portStats.available}</p>
                      <p className="text-sm text-slate-600">Total: {portStats.total}</p>
                      {isTooFar ? (
                        <p className="text-xs text-red-600 mt-2">
                          Too far to reserve — approx {Math.round(travelMinutes)} min away
                        </p>
                      ) : isReserved ? (
                        <p className="text-xs text-emerald-700 mt-2">This port type is reserved by you.</p>
                      ) : hasActiveReservation ? (
                        <p className="text-xs text-red-600 mt-2">You already have an active reservation.</p>
                      ) : isClickable ? (
                        <p className="text-xs text-blue-600 mt-2">Click to reserve one of these ports</p>
                      ) : (
                        <p className="text-xs text-slate-500 mt-2">No available ports to reserve</p>
                      )}
                      {isReserved && (
                        <button
                          type="button"
                          onClick={() => handleCancelReservation()}
                          disabled={reservationLoading}
                          className="mt-3 inline-flex rounded-full bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {reservationLoading ? 'Cancelling…' : 'Cancel Reservation'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                onClick={() => navigate(-1)}
                className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back
              </button>

              <div className="flex gap-2">
                <button
                  onClick={handleRefreshStation}
                  disabled={isRefreshing}
                  className="rounded-full border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <span>{isRefreshing ? "Refreshing..." : "🔄 Refresh"}</span>
                </button>

                {origin && (
                  <button
                    onClick={() =>
                      navigate(
                        `/page?latitude=${origin.latitude}&longitude=${origin.longitude}&destinationLat=${station.latitude}&destinationLng=${station.longitude}`
                      )
                    }
                    className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                  >
                    Show route
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showReserveModal && selectedCharger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {isManageMode ? `Manage ${selectedCharger.label} Reservation` : `Reserve ${selectedCharger.label} Port`}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Station: {station.name}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowReserveModal(false);
                  setIsManageMode(false);
                }}
                className="text-slate-500 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex justify-between text-sm text-slate-700">
                <span>Charger Type</span>
                <span>{selectedCharger.label}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-700">
                <span>Available</span>
                <span>{station.portTypes?.[selectedCharger.key]?.available ?? 0}</span>
              </div>
              <div className="flex justify-between text-sm text-slate-700">
                <span>Total</span>
                <span>{station.portTypes?.[selectedCharger.key]?.total ?? 0}</span>
              </div>
            </div>

            {reservationMessage && (
              <div className="mt-4 rounded-2xl border px-4 py-3 text-sm text-slate-800 bg-slate-50">
                {reservationMessage}
              </div>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => {
                  setShowReserveModal(false);
                  setIsManageMode(false);
                }}
                className="w-full rounded-full border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
                      {!isManageMode && !reservationSuccess && (
                <button
                  onClick={handleConfirmReserve}
                  disabled={reservationLoading}
                  className="w-full rounded-full bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reservationLoading ? 'Reserving…' : 'Confirm Reserve'}
                </button>
              )}
            </div>

            {reservationSuccess && (
              <>
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
                  Reserved {selectedCharger.label} port #{reservationSuccess.portNumber} successfully.
                </div>
                {remainingTime && (
                  <div className="mt-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                    <div className="font-semibold">Time remaining: {remainingTime.minutes}:{remainingTime.seconds.toString().padStart(2, '0')}</div>
                    <div className="text-xs mt-1">You can cancel until the timer expires</div>
                  </div>
                )}
                {isExpired && (
                  <div className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 font-semibold">
                    Reservation expired. Cancellation no longer available.
                  </div>
                )}
                <button
                  onClick={() => handleCancelReservation(activeReservation?.reservationId || activeReservation?._id)}
                  disabled={reservationLoading || isExpired || !remainingTime}
                  className="mt-3 w-full rounded-full bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {reservationLoading ? 'Cancelling…' : isExpired ? 'Expired' : 'Cancel Reservation'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StationDetails;
