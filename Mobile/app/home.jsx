import React from 'react';
import UserProtectWrapper from './pages/UserProtectWrapper';
import Home from './pages/Home';

const HomeRoute = () => (
  <UserProtectWrapper>
    <Home />
  </UserProtectWrapper>
);

export default HomeRoute;
