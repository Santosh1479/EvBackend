import React from 'react';
import UserProtectWrapper from '../pages/UserProtectWrapper';
import StationDetails from '../pages/StationDetails';

const StationRoute = () => (
  <UserProtectWrapper>
    <StationDetails />
  </UserProtectWrapper>
);

export default StationRoute;
