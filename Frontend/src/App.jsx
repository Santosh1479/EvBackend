import React from "react";
import { Route, Routes } from "react-router-dom";
import Start from "./pages/Start";
import UserLogin from "./pages/UserLogin";
import UserSignup from "./pages/UserSignup";
import Home from "./pages/Home";
import UserProtectWrapper from "./pages/UserProtectWrapper";
import UserLogout from "./pages/UserLogout";
import Page from "./pages/Page";
import StationDetails from "./pages/StationDetails";
import ReservationHist from "./pages/Reservationhist";
import Subscribe from "./pages/Subscribe";

const App = () => {
  return (
    <div className="">
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/login" element={<UserLogin />} />
        <Route path="/page" element={<Page />} />
        <Route
          path="/station/:stationId"
          element={
            <UserProtectWrapper>
              <StationDetails />
            </UserProtectWrapper>
          }
        />

        <Route path="/signup" element={<UserSignup />} />
        <Route
          path="/home"
          element={
            <UserProtectWrapper>
              <Home />
            </UserProtectWrapper>
          }
        />

        <Route
          path="/home/reservation-history"
          element={
            <UserProtectWrapper>
              <ReservationHist />
            </UserProtectWrapper>
          }
        />

        <Route
          path="/home/subscribe"
          element={
            <UserProtectWrapper>
              <Subscribe />
            </UserProtectWrapper>
          }
        />

        <Route
          path="/users/logout"
          element={
            <UserProtectWrapper>
              <UserLogout />
            </UserProtectWrapper>
          }
        />
      </Routes>
    </div>
  );
};

export default App;
