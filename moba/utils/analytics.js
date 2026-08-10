import analytics from '@react-native-firebase/analytics';

export const logEvent = async (eventName, params = {}) => {
  try {
    await analytics().logEvent(eventName, params);
    console.log('[Analytics] Logged:', eventName, params);
  } catch (error) {
    console.warn('[Analytics] Failed:', eventName, error?.message);
  }
};

export const setUserProperties = async (properties = {}) => {
  try {
    const { role, department, semester, college } = properties;
    
    if (role) await analytics().setUserProperty('role', role);
    if (department) await analytics().setUserProperty('department', department);
    if (semester) await analytics().setUserProperty('semester', String(semester));
    if (college) await analytics().setUserProperty('college_code', college);
    
    console.log('[Analytics] User properties set:', properties);
  } catch (error) {
    console.warn('[Analytics] Failed to set user properties:', error?.message);
  }
};

export default { logEvent, setUserProperties };
