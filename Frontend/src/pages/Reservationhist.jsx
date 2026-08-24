import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const ReservationHist = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || localStorage.getItem("authToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    const fetchReservations = async () => {
      try {
        const response = await axios.get("http://localhost:3000/reservation/my-reservations", {
          headers: getAuthHeaders(),
        });
        setReservations(response.data.reservations || []);
      } catch (error) {
        console.error("Error loading reservation history:", error);
        setReservations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchReservations();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 text-gray-800">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-red-600">EV app</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">Reservation History</h1>
          </div>
          <Link
            to="/home"
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-md"
          >
            Back to Home
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">Loading your reservations...</div>
        ) : reservations.length === 0 ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
            <p className="text-lg font-semibold text-gray-700">No reservation history yet.</p>
            <p className="mt-2 text-sm text-gray-500">Your past and active reservations will appear here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reservations.map((reservation) => (
              <div key={reservation._id || reservation.reservationId} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-bold text-gray-900">
                      {reservation.stationId?.name || "Charging station"}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {reservation.chargerType?.toUpperCase()} • Port {reservation.portNumber}
                    </p>
                  </div>
                  <span className="rounded-full bg-red-100 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-red-700">
                    {reservation.status}
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                  <div>
                    <p className="font-medium text-gray-500">Reserved</p>
                    <p>{new Date(reservation.reservedAt).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="font-medium text-gray-500">Expires</p>
                    <p>{new Date(reservation.expiresAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ReservationHist;
