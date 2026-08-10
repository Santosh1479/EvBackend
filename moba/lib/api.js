import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import StorageManager from '../utils/StorageManager';
import NetInfo from '@react-native-community/netinfo';
import { DeviceEventEmitter } from 'react-native';

// ============================================================================
// CONFIGURATION & CONSTANTS
// ============================================================================

const API_BASE_URL = 'http://192.168.15.89:5000';

const API_CONFIG = {
  TIMEOUT: 1160000,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  MAX_CACHE_SIZE: 50,
  LOG_BATCH_SIZE: 10,
};

// ============================================================================
// ENHANCED LOGGING SYSTEM WITH COUNTERS
// ============================================================================

class APILogger {
  constructor() {
    this.logs = [];
    this.maxLogs = 100;
    
    // 📊 COUNTERS & STATISTICS
    this.stats = {
      sessionStartTime: Date.now(),
      totalAPIsCalled: 0,
      successfulAPIs: 0,
      failedAPIs: 0,
      cancelledAPIs: 0,
      timeoutAPIs: 0,
      networkErrorAPIs: 0,
      retryAttempts: 0,
      totalRequestSize: 0,
      totalResponseSize: 0,
      loginTime: null,
      lastAPICallTime: null,
      apisByEndpoint: {},
      apisByMethod: {
        GET: 0,
        POST: 0,
        PUT: 0,
        DELETE: 0,
        PATCH: 0,
      },
    };
  }

  // 📤 LOG REQUEST (Sent to Server)
  logRequest(config, token) {
    this.stats.totalAPIsCalled++;
    this.stats.lastAPICallTime = Date.now();
    
    const requestSize = config.data ? JSON.stringify(config.data).length : 0;
    this.stats.totalRequestSize += requestSize;

    const method = config.method?.toUpperCase() || 'GET';
    this.stats.apisByMethod[method]++;

    // Track by endpoint
    const endpoint = config.url;
    if (!this.stats.apisByEndpoint[endpoint]) {
      this.stats.apisByEndpoint[endpoint] = { count: 0, success: 0, failed: 0 };
    }
    this.stats.apisByEndpoint[endpoint].count++;

    const requestLog = {
      timestamp: new Date().toISOString(),
      type: '📤 REQUEST SENT',
      method: method,
      endpoint: config.url,
      baseURL: API_BASE_URL,
      headers: {
        'Authorization': token ? 'Bearer [TOKEN]' : 'None',
        'Content-Type': config.headers?.['Content-Type'] || 'application/json',
      },
      queryParams: config.params || null,
      payload: config.data ? this.sanitizeData(config.data) : null,
      payloadSize: config.data ? `${(JSON.stringify(config.data).length / 1024).toFixed(2)} KB` : '0 KB',
      timeout: `${API_CONFIG.TIMEOUT}ms`,
    };

    console.log('\n' + '='.repeat(80));
    console.log('📤 API REQUEST SENT');
    console.log('='.repeat(80));
    console.log(`⏰ Time: ${requestLog.timestamp}`);
    console.log(`📍 Method: ${requestLog.method}`);
    console.log(`🔗 Endpoint: ${requestLog.endpoint}`);
    console.log(`📦 Payload Size: ${requestLog.payloadSize}`);
    console.log(`📊 [API Call #${this.stats.totalAPIsCalled}]`);
    console.log('-'.repeat(80));
    console.log('📋 Headers:');
    console.log(JSON.stringify(requestLog.headers, null, 2));
    if (requestLog.queryParams) {
      console.log('\n🔍 Query Params:');
      console.log(JSON.stringify(requestLog.queryParams, null, 2));
    }
    if (requestLog.payload) {
      console.log('\n📨 Request Payload:');
      console.log(JSON.stringify(requestLog.payload, null, 2));
    }
    console.log('='.repeat(80) + '\n');

    this.addLog(requestLog);
  }

  // 📥 LOG RESPONSE (Received from Server)
  logResponse(response, duration) {
    this.stats.successfulAPIs++;
    
    const responseData = response.data;
    const responseSize = JSON.stringify(responseData).length;
    this.stats.totalResponseSize += responseSize;

    // Track by endpoint
    const endpoint = response.config?.url;
    if (this.stats.apisByEndpoint[endpoint]) {
      this.stats.apisByEndpoint[endpoint].success++;
    }

    const responseLog = {
      timestamp: new Date().toISOString(),
      type: '📥 RESPONSE RECEIVED',
      method: response.config?.method?.toUpperCase(),
      endpoint: response.config?.url,
      status: response.status,
      statusText: response.statusText,
      duration: `${duration}ms`,
      responseSize: `${(responseSize / 1024).toFixed(2)} KB`,
      headers: {
        'Content-Type': response.headers?.['content-type'],
        'Server': response.headers?.['server'],
      },
      data: this.sanitizeData(responseData),
    };

    console.log('\n' + '='.repeat(80));
    console.log('📥 API RESPONSE RECEIVED');
    console.log('='.repeat(80));
    console.log(`⏰ Time: ${responseLog.timestamp}`);
    console.log(`📍 Endpoint: ${responseLog.endpoint}`);
    console.log(`✅ Status: ${responseLog.status} ${responseLog.statusText}`);
    console.log(`⚡ Duration: ${responseLog.duration}`);
    console.log(`📦 Response Size: ${responseLog.responseSize}`);
    console.log(`✅ Success Count: ${this.stats.successfulAPIs}`);
    console.log('-'.repeat(80));
    console.log('📋 Response Headers:');
    console.log(JSON.stringify(responseLog.headers, null, 2));
    console.log('\n📨 Response Data:');
    console.log(JSON.stringify(responseLog.data, null, 2));
    console.log('='.repeat(80) + '\n');

    this.addLog(responseLog);
  }

  // ❌ LOG ERROR
  logError(error, config, duration) {
    this.stats.failedAPIs++;

    const status = error.response?.status;
    if (status === 408 || error.code === 'ECONNABORTED') {
      this.stats.timeoutAPIs++;
    }
    if (!error.response) {
      this.stats.networkErrorAPIs++;
    }

    // Track by endpoint
    const endpoint = config?.url;
    if (this.stats.apisByEndpoint[endpoint]) {
      this.stats.apisByEndpoint[endpoint].failed++;
    }

    const errorLog = {
      timestamp: new Date().toISOString(),
      type: '❌ ERROR',
      method: config?.method?.toUpperCase(),
      endpoint: config?.url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      duration: `${duration}ms`,
      errorType: error.isNetworkError ? 'NETWORK_ERROR' : error.isTimeout ? 'TIMEOUT' : 'SERVER_ERROR',
      errorMessage: error.message,
      errorData: error.response?.data,
      errorStack: error.stack?.split('\n').slice(0, 3).join('\n'),
    };

    console.log('\n' + '='.repeat(80));
    console.log('❌ API ERROR');
    console.log('='.repeat(80));
    console.log(`⏰ Time: ${errorLog.timestamp}`);
    console.log(`📍 Endpoint: ${errorLog.endpoint}`);
    console.log(`📊 Status: ${errorLog.status || 'N/A'} ${errorLog.statusText || ''}`);
    console.log(`⚡ Duration: ${errorLog.duration}`);
    console.log(`🔴 Error Type: ${errorLog.errorType}`);
    console.log(`💬 Message: ${errorLog.errorMessage}`);
    console.log(`❌ Failed Count: ${this.stats.failedAPIs}`);
    console.log('-'.repeat(80));
    if (errorLog.errorData) {
      console.log('📨 Error Response:');
      console.log(JSON.stringify(errorLog.errorData, null, 2));
    }
    console.log('='.repeat(80) + '\n');

    this.addLog(errorLog);
  }

  // 🔄 LOG RETRY
  logRetry(attempt, endpoint, delay) {
    this.stats.retryAttempts++;
    this.stats.cancelledAPIs++;

    const retryLog = {
      timestamp: new Date().toISOString(),
      type: '🔄 RETRY ATTEMPT',
      attempt: `${attempt}/${API_CONFIG.RETRY_ATTEMPTS}`,
      endpoint: endpoint,
      delay: `${delay}ms`,
    };

    console.log('\n' + '─'.repeat(80));
    console.log(`🔄 RETRY: Attempt ${retryLog.attempt} | Endpoint: ${retryLog.endpoint}`);
    console.log(`⏱️  Waiting ${retryLog.delay} before retry...`);
    console.log(`🔄 Total Retries: ${this.stats.retryAttempts}`);
    console.log('─'.repeat(80) + '\n');

    this.addLog(retryLog);
  }

  // 🔐 LOG TOKEN REFRESH
  logTokenRefresh(source) {
    const tokenLog = {
      timestamp: new Date().toISOString(),
      type: '🔐 TOKEN REFRESHED',
      source: source,
    };

    console.log('\n' + '─'.repeat(80));
    console.log(`🔐 TOKEN REFRESHED (${source})`);
    console.log('─'.repeat(80) + '\n');

    this.addLog(tokenLog);
  }

  // 🚪 LOG LOGIN
  logLogin(email, role) {
    this.stats.loginTime = Date.now();
    this.stats.sessionStartTime = Date.now();
    
    const loginLog = {
      timestamp: new Date().toISOString(),
      type: '🚪 LOGIN ATTEMPT',
      email: email,
      role: role,
    };

    console.log('\n' + '═'.repeat(80));
    console.log('🚪 LOGIN ATTEMPT');
    console.log('═'.repeat(80));
    console.log(`📧 Email: ${email}`);
    console.log(`👤 Role: ${role}`);
    console.log('═'.repeat(80) + '\n');

    this.addLog(loginLog);
  }

  // 📝 LOG REGISTER
  logRegister(name, email, role) {
    const registerLog = {
      timestamp: new Date().toISOString(),
      type: '📝 REGISTRATION ATTEMPT',
      name: name,
      email: email,
      role: role,
    };

    console.log('\n' + '═'.repeat(80));
    console.log('📝 REGISTRATION ATTEMPT');
    console.log('═'.repeat(80));
    console.log(`👤 Name: ${name}`);
    console.log(`📧 Email: ${email}`);
    console.log(`🎓 Role: ${role}`);
    console.log('═'.repeat(80) + '\n');

    this.addLog(registerLog);
  }

  // 🚪 LOG LOGOUT
  logLogout() {
    const logoutLog = {
      timestamp: new Date().toISOString(),
      type: '🚪 LOGOUT',
    };

    console.log('\n' + '═'.repeat(80));
    console.log('🚪 LOGOUT INITIATED');
    console.log('═'.repeat(80));
    console.log(`⏰ Time: ${logoutLog.timestamp}`);
    console.log('═'.repeat(80) + '\n');

    this.addLog(logoutLog);
  }

  // 📊 GET STATISTICS SUMMARY
  getStatsSummary() {
    const sessionDuration = Date.now() - this.stats.sessionStartTime;
    const totalSize = (this.stats.totalRequestSize + this.stats.totalResponseSize) / 1024;
    const avgResponseTime = this.logs.filter(l => l.duration).length > 0 
      ? this.logs.filter(l => l.duration).reduce((sum, l) => sum + parseInt(l.duration), 0) / this.logs.filter(l => l.duration).length
      : 0;

    const summary = {
      '📊 SESSION OVERVIEW': {
        'Session Duration': this.formatDuration(sessionDuration),
        'Session Start': new Date(this.stats.sessionStartTime).toLocaleTimeString(),
        'Last API Call': this.stats.lastAPICallTime ? new Date(this.stats.lastAPICallTime).toLocaleTimeString() : 'N/A',
      },
      '📈 API STATISTICS': {
        'Total APIs Called': this.stats.totalAPIsCalled,
        'Successful APIs': `${this.stats.successfulAPIs} ✅`,
        'Failed APIs': `${this.stats.failedAPIs} ❌`,
        'Network Errors': `${this.stats.networkErrorAPIs}`,
        'Timeout Errors': `${this.stats.timeoutAPIs} ⏱️`,
        'Cancelled/Retried': `${this.stats.cancelledAPIs}`,
        'Retry Attempts': `${this.stats.retryAttempts} 🔄`,
      },
      '📦 DATA TRANSFER': {
        'Total Request Size': `${(this.stats.totalRequestSize / 1024).toFixed(2)} KB`,
        'Total Response Size': `${(this.stats.totalResponseSize / 1024).toFixed(2)} KB`,
        'Total Data Transferred': `${totalSize.toFixed(2)} KB`,
        'Avg Response Time': `${avgResponseTime.toFixed(0)}ms`,
      },
      '🔧 API METHODS': {
        'GET Requests': this.stats.apisByMethod.GET,
        'POST Requests': this.stats.apisByMethod.POST,
        'PUT Requests': this.stats.apisByMethod.PUT,
        'DELETE Requests': this.stats.apisByMethod.DELETE,
        'PATCH Requests': this.stats.apisByMethod.PATCH,
      },
    };

    return summary;
  }

  // 🎯 LOG STATISTICS TO CONSOLE
  logStatistics() {
    const summary = this.getStatsSummary();

    console.log('\n' + '╔' + '═'.repeat(78) + '╗');
    console.log('║' + ' '.repeat(20) + '📊 API STATISTICS SUMMARY' + ' '.repeat(32) + '║');
    console.log('╚' + '═'.repeat(78) + '╝');

    Object.entries(summary).forEach(([section, stats]) => {
      console.log('\n' + '─'.repeat(80));
      console.log(`📋 ${section}`);
      console.log('─'.repeat(80));
      Object.entries(stats).forEach(([key, value]) => {
        console.log(`  ${key.padEnd(25)} : ${value}`);
      });
    });

    console.log('\n' + '═'.repeat(80) + '\n');
  }

  // 🔍 GET ENDPOINT STATS
  getEndpointStats() {
    console.log('\n' + '═'.repeat(80));
    console.log('🔍 ENDPOINT STATISTICS');
    console.log('═'.repeat(80));

    Object.entries(this.stats.apisByEndpoint).forEach(([endpoint, stats]) => {
      const successRate = stats.count > 0 ? ((stats.success / stats.count) * 100).toFixed(1) : 0;
      console.log(`\n📍 ${endpoint}`);
      console.log(`   Total Calls: ${stats.count} | Success: ${stats.success} | Failed: ${stats.failed} | Success Rate: ${successRate}%`);
    });

    console.log('\n' + '═'.repeat(80) + '\n');
  }

  // 📊 GET ALL LOGS
  getAllLogs() {
    return this.logs;
  }

  // 🧹 CLEAR LOGS
  clearLogs() {
    this.logs = [];
  }

  // 🧹 RESET STATISTICS
  resetStats() {
    this.stats = {
      sessionStartTime: Date.now(),
      totalAPIsCalled: 0,
      successfulAPIs: 0,
      failedAPIs: 0,
      cancelledAPIs: 0,
      timeoutAPIs: 0,
      networkErrorAPIs: 0,
      retryAttempts: 0,
      totalRequestSize: 0,
      totalResponseSize: 0,
      loginTime: null,
      lastAPICallTime: null,
      apisByEndpoint: {},
      apisByMethod: {
        GET: 0,
        POST: 0,
        PUT: 0,
        DELETE: 0,
        PATCH: 0,
      },
    };
  }

  // 🛡️ SANITIZE SENSITIVE DATA
  sanitizeData(data) {
    if (!data) return null;
    const sanitized = JSON.parse(JSON.stringify(data));

    if (sanitized.password) sanitized.password = '[REDACTED]';
    if (sanitized.newPassword) sanitized.newPassword = '[REDACTED]';
    if (sanitized.resetOtp) sanitized.resetOtp = '[REDACTED]';
    if (sanitized.otp) sanitized.otp = '[REDACTED]';

    return sanitized;
  }

  // ⏰ FORMAT DURATION
  formatDuration(ms) {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(2)}s`;
    return `${(ms / 60000).toFixed(2)}min`;
  }

  addLog(log) {
    this.logs.push(log);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }
  }
}

const apiLogger = new APILogger();

// ============================================================================
// SIMPLIFIED TOKEN CACHE
// ============================================================================

class TokenCache {
  constructor() {
    this.accessToken = null;
    this.tokenExpiry = null;
    this.lastFetch = null;
  }

  set(accessToken, expiresIn = 86400) {
    this.accessToken = accessToken;
    this.tokenExpiry = Date.now() + expiresIn * 1000;
    this.lastFetch = Date.now();
  }

  get() {
    return this.accessToken;
  }

  isExpired() {
    if (!this.tokenExpiry) return true;
    return Date.now() >= this.tokenExpiry;
  }

  clear() {
    this.accessToken = null;
    this.tokenExpiry = null;
    this.lastFetch = null;
  }
}

const tokenCache = new TokenCache();

// ============================================================================
// 401 HANDLER
// ============================================================================

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// ============================================================================
// REQUEST CACHE
// ============================================================================

class RequestCache {
  constructor(maxSize = API_CONFIG.MAX_CACHE_SIZE) {
    this.cache = new Map();
    this.maxSize = maxSize;
  }

  getKey(config) {
    return `${config.method}:${config.url}:${JSON.stringify(config.params || {})}`;
  }

  get(config) {
    const key = this.getKey(config);
    return this.cache.get(key);
  }

  set(config, promise) {
    const key = this.getKey(config);

    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }

    this.cache.set(key, promise);

    promise.finally(() => {
      setTimeout(() => this.cache.delete(key), 100);
    });
  }

  clear() {
    this.cache.clear();
  }
}

const requestCache = new RequestCache();

// ============================================================================
// OFFLINE QUEUE
// ============================================================================

class OfflineQueue {
  constructor() {
    this.queue = [];
    this.isOnline = true;
    this.isProcessing = false;

    NetInfo.addEventListener(state => {
      this.isOnline = state.isConnected;
      if (this.isOnline && !this.isProcessing) {
        this.processQueue();
      }
    });
  }

  add(config) {
    if (config.method?.toLowerCase() === 'get') return;
    this.queue.push({
      config,
      timestamp: Date.now(),
      attempts: 0,
    });
  }

  async processQueue() {
    if (!this.isOnline || this.isProcessing || this.queue.length === 0) return;
    this.isProcessing = true;

    while (this.queue.length > 0) {
      const item = this.queue[0];
      try {
        await apiClient(item.config);
        this.queue.shift();
      } catch (error) {
        item.attempts++;
        if (item.attempts >= API_CONFIG.RETRY_ATTEMPTS) {
          console.error('[QUEUE] Max retries reached, removing:', item.config.url);
          this.queue.shift();
        } else {
          break;
        }
      }
    }
    this.isProcessing = false;
  }

  clear() {
    this.queue = [];
  }
}

const offlineQueue = new OfflineQueue();

// ============================================================================
// AXIOS INSTANCE
// ============================================================================

const apiClient = axios.create({
  timeout: API_CONFIG.TIMEOUT,
  baseURL: API_BASE_URL,
});

export { apiClient, apiLogger };

// ============================================================================
// STORAGE HELPERS
// ============================================================================

const getStoredToken = async () => {
  if (tokenCache.accessToken) {
    return tokenCache.accessToken;
  }

  try {
    let token = await StorageManager.getItem('access_token');
    if (token) {
      tokenCache.accessToken = token;
      return token;
    }

    token = await AsyncStorage.getItem('access_token');
    if (token) {
      await StorageManager.setItem('access_token', token);
      tokenCache.accessToken = token;
      return token;
    }

    return null;
  } catch (err) {
    return null;
  }
};

const storeToken = async (accessToken) => {
  try {
    tokenCache.set(accessToken, 86400);

    await Promise.all([
      StorageManager.setItem('access_token', accessToken),
      AsyncStorage.setItem('access_token', accessToken),
    ]);

    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
    apiLogger.logTokenRefresh('New Login');

    console.log('[STORAGE] ✓ Access token stored');
  } catch (err) {
    console.error('[STORAGE] Failed to store token:', err);
    throw err;
  }
};

// ============================================================================
// LOGOUT WITH CLEANUP
// ============================================================================

export const logoutUser = async () => {
  try {
    apiLogger.logLogout();

    tokenCache.clear();
    requestCache.clear();
    offlineQueue.clear();

    try {
      try {
        await apiClient.post('/students/logout');
      } catch (e) {
        if (e.response?.status === 404) {
          await apiClient.post('/auth/logout');
        }
      }
    } catch (err) {
      console.warn('[AUTH] Logout notification failed:', err.message);
    }

    const keysToRemove = [
      'access_token', 'token_expiry', 'authToken', 'role', 'name', 'userName',
      'usn', 'email', 'userEmail', 'department', 'collegecode', 'approval',
      'userProfilePic', 'userPlan', 'isPaid', 'isOnboarded', 'fcm_token',
      'unreadNotifications', 'cachedStudentProfile', 'cachedStudentDrives',
      'cachedDashboardData', 'lastDashboardApiCall', 'cachedHodProfile',
      'lastHodApiCall', 'cachedOfficerProfile', 'lastOfficerApiCall',
      'verfiy_update_access', 'authorized_access', 'authorized_student',
      'lastProfileApiCall', 'lastDrivesApiCall', 'lastNotificationsCall',
      'atsAnalysesCount', 'college_departments', 'collegeId', 'testLimits',
      'resumeScore', 'selectedYear', 'driveView', 'profileRefreshTime',
      'drivesRefreshTime',
    ];

    await Promise.all([
      AsyncStorage.multiRemove(keysToRemove),
      StorageManager.removeItem('access_token'),
    ]);

    delete apiClient.defaults.headers.common.Authorization;
    DeviceEventEmitter.emit('AUTH_LOGOUT');

    console.log('[AUTH] ✓ Complete logout');
  } catch (err) {
    console.error('[AUTH] Logout error:', err);
    DeviceEventEmitter.emit('AUTH_LOGOUT');
  }
};

// ============================================================================
// REQUEST INTERCEPTOR (WITH LOGGING)
// ============================================================================

apiClient.interceptors.request.use(
  async (config) => {
    config.metadata = { startTime: Date.now() };

    try {
      const cachedRequest = requestCache.get(config);
      if (cachedRequest) {
        return cachedRequest;
      }

      const token = await getStoredToken();
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }

      // ✅ LOG REQUEST WITH FULL DETAILS
      apiLogger.logRequest(config, token);

      return config;
    } catch (err) {
      console.error('[INTERCEPTOR] Request error:', err);
      return Promise.reject(err);
    }
  },
  (error) => Promise.reject(error)
);

// ============================================================================
// RESPONSE INTERCEPTOR (WITH LOGGING)
// ============================================================================

apiClient.interceptors.response.use(
  (response) => {
    const { config } = response;
    const duration = config.metadata ? Date.now() - config.metadata.startTime : 0;

    // ✅ LOG RESPONSE WITH FULL DETAILS
    apiLogger.logResponse(response, duration);

    const newToken = response.headers['x-new-token'];
    if (newToken) {
      (async () => {
        try {
          await storeToken(newToken);
        } catch (err) {
          console.warn('[AUTH] Failed to store refreshed token:', err.message);
        }
      })();
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config || {};
    const status = error.response?.status;
    const duration = originalRequest?.metadata ? Date.now() - originalRequest.metadata.startTime : 0;

    // ✅ LOG ERROR WITH FULL DETAILS
    apiLogger.logError(error, originalRequest, duration);

    if (!error.response) {
      error.isNetworkError = true;
      error.code = 'NETWORK_ERROR';
    }

    if (error.code === 'ECONNABORTED') {
      error.isTimeout = true;
      error.code = 'TIMEOUT';
    }

    if (status === 401) {
      if (originalRequest._retry) {
        return Promise.reject(error);
      }

      originalRequest._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;

        try {
          tokenCache.clear();
          delete apiClient.defaults.headers.common.Authorization;
          await AsyncStorage.multiRemove(['access_token', 'token_expiry']);
          await StorageManager.removeItem('access_token');
          DeviceEventEmitter.emit('SESSION_EXPIRED');
          processQueue(error, null);
        } catch (refreshError) {
          processQueue(refreshError, null);
          return Promise.reject(refreshError);
        } finally {
          isRefreshing = false;
        }
      } else {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => {
          return apiClient(originalRequest);
        }).catch(err => {
          return Promise.reject(err);
        });
      }

      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

// ============================================================================
// LOGIN
// ============================================================================

export const loginUser = async (email, password, role) => {
  try {
    apiLogger.logLogin(email, role);

    isRefreshing = false;
    failedQueue = [];

    await AsyncStorage.multiRemove([
      'cachedStudentProfile',
      'cachedStudentDrives',
      'cachedDashboardData',
      'lastDashboardApiCall',
      'unreadNotifications'
    ]);

    const endpoint = `/${role.toLowerCase()}/login`;

    const response = await apiClient.post(endpoint, {
      email,
      password,
    });

    const data = response.data;

    if (data?.accessToken) {
      await storeToken(data.accessToken);
    }

    return data;

  } catch (error) {
    let errorMessage = 'Login failed';
    let errorDetails = {};

    if (error.response?.data) {
      const responseData = error.response.data;
      errorMessage =
        responseData.message ||
        responseData.error ||
        responseData.msg ||
        (Array.isArray(responseData.errors) && responseData.errors[0]?.message) ||
        errorMessage;

      errorDetails = responseData;
    }

    console.error('[AUTH] Login failed:', {
      status: error.response?.status,
      message: errorMessage,
      url: error.config?.url,
      baseURL: error.config?.baseURL,
      isNetworkError: !error.response,
      fullResponse: errorDetails,
    });

    if (!error.response) {
      const networkError = new Error(
        'Unable to connect to server. Check your internet connection or if the server is running.'
      );
      networkError.isNetworkError = true;
      networkError.originalError = error;
      throw networkError;
    }

    const serverError = new Error(errorMessage);
    serverError.status = error.response?.status;
    serverError.response = error.response?.data;
    throw serverError;
  }
};

// ============================================================================
// REGISTER
// ============================================================================

export const registerUser = async (name, email, password, role, additionalData = {}) => {
  try {
    apiLogger.logRegister(name, email, role);

    const normalizedRole = role.toLowerCase();
    const endpoint = `/${normalizedRole}/register`;

    const payload = {
      name,
      email,
      password,
      phone: additionalData.phone,
    };

    if (normalizedRole === 'students') {
      payload.usn = additionalData.usn;
      payload.skills = additionalData.skills || [];
    } else if (normalizedRole === 'hods') {
      payload.department = additionalData.department;
      payload.collegeCode = additionalData.collegecode || additionalData.collegeCode;
    } else if (normalizedRole === 'placeofficers') {
      payload.collegeCode = additionalData.collegecode || additionalData.collegeCode;
    }

    const registerClient = axios.create({
      timeout: API_CONFIG.TIMEOUT,
      baseURL: API_BASE_URL,
    });

    const response = await registerClient.post(endpoint, payload);
    const data = response.data;

    if (data?.success && data?.accessToken) {
      await storeToken(data.accessToken);
      return data;
    }

    throw new Error(data?.message || 'Registration failed');

  } catch (error) {
    const backendError = error.response?.data?.message || error.response?.data?.error;

    const newError = new Error(backendError || error.message || 'Registration failed');
    newError.status = error.response?.status;
    newError.response = error.response?.data;

    throw newError;
  }
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export const getAtsScore = async () => {
  try {
    const response = await apiClient.get('/students/get-ats');
    return response.data;
  } catch (error) {
    if (error.response?.status === 400 && error.response?.data?.message?.includes('USN')) {
      throw {
        message: 'USN not available',
        code: 'USN_MISSING',
        isExpected: true,
      };
    }
    throw new Error(
      error.response?.data?.message ||
      error.message ||
      'Failed to get ATS score'
    );
  }
};

export const calculateAtsScore = async (resumeText) => {
  try {
    const response = await apiClient.post(
      '/students/calculate-ats',
      { resumeText },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );
    return response.data;
  } catch (error) {
    if (error.isTimeout) {
      throw new Error('ATS calculation timed out. Please try again.');
    }
    throw new Error(
      error.response?.data?.message ||
      error.message ||
      'Failed to calculate ATS score'
    );
  }
};

export const getAccessToken = async () => {
  const token = await getStoredToken();
  if (!token) throw new Error('Access token not found');
  return token;
};

export const createCancelToken = () => {
  const source = axios.CancelToken.source();
  return source;
};

// 📊 GET ALL LOGS
export const getAllAPILogs = () => apiLogger.getAllLogs();

// 🧹 CLEAR LOGS
export const clearAPILogs = () => apiLogger.clearLogs();

export const cleanup = () => {
  requestCache.clear();
  offlineQueue.clear();
};

export default apiClient;