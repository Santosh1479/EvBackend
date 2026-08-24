import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

const Subscribe = () => {
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || localStorage.getItem("authToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const fetchPlans = async () => {
    try {
      const response = await axios.get("http://localhost:3000/subscription/plans");
      const planList = Object.entries(response.data.plans || {}).map(([key, item]) => ({
        key,
        ...item,
      }));
      setPlans(planList);
    } catch (error) {
      console.error("Error fetching plans:", error);
    }
  };

  const fetchStatus = async () => {
    try {
      const response = await axios.get("http://localhost:3000/subscription/status", {
        headers: getAuthHeaders(),
      });
      setStatus(response.data.subscription || null);
    } catch (error) {
      console.error("Error fetching subscription status:", error);
      setStatus(null);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      await fetchPlans();
      await fetchStatus();
      setLoading(false);
    };

    loadData();
  }, []);

  const handleSubscribe = async (planKey) => {
    try {
      const response = await axios.post(
        "http://localhost:3000/subscription/subscribe",
        { plan: planKey },
        { headers: getAuthHeaders() }
      );

      if (response.data.success) {
        setStatus(response.data.subscription);
        alert(`Subscribed to ${response.data.subscription?.plan || planKey} successfully.`);
      }
    } catch (error) {
      console.error("Error subscribing:", error);
      alert(error.response?.data?.message || "Unable to complete subscription.");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 text-gray-800">
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-red-600">EV app</p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">Subscription Plans</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="rounded-full bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-md"
          >
            Back to Home
          </button>
        </div>

        {status?.isSubscribed && (
          <div className="mb-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide">Current plan</p>
            <p className="mt-1 text-xl font-bold">{status.plan}</p>
            <p className="mt-1 text-sm">
              Active until {new Date(status.expiryDate).toLocaleDateString()}
            </p>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">Loading plans...</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {plans.map((plan) => (
              <div key={plan.key} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900">{plan.name}</h2>
                  <span className="rounded-full bg-red-100 px-2 py-1 text-xs font-bold uppercase tracking-wide text-red-700">
                    {plan.key}
                  </span>
                </div>

                <p className="mt-4 text-3xl font-black text-red-600">₹{plan.price}</p>
                <p className="mt-1 text-sm text-gray-500">per month</p>

                <ul className="mt-5 space-y-2 text-sm text-gray-600">
                  {plan.features?.map((feature, index) => (
                    <li key={`${plan.key}-${index}`} className="flex items-start gap-2">
                      <span className="mt-1 inline-block h-2 w-2 rounded-full bg-red-500" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => handleSubscribe(plan.key)}
                  className="mt-6 w-full rounded-xl bg-red-600 px-4 py-3 font-semibold text-white shadow-md transition hover:bg-red-700"
                >
                  {status?.isSubscribed && status.plan === plan.key ? "Current Plan" : "Subscribe"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Subscribe;
