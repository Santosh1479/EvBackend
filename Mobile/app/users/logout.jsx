import React from 'react';
import UserProtectWrapper from '../pages/UserProtectWrapper';
import UserLogout from '../pages/UserLogout';

const LogoutRoute = () => (
  <UserProtectWrapper>
    <UserLogout />
  </UserProtectWrapper>
);

export default LogoutRoute;
