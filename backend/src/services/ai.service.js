/**
 * AI Service Client
 * 
 * Centralized HTTP client for communicating with the Python AI microservice
 * (Evacuation Engine, Graph Routing, Hazard Risk Scoring, Floorplan Parser).
 */

const logger = require('../utils/logger');

class AiService {
  constructor() {
    this.baseUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
    this.timeoutMs = parseInt(process.env.AI_SERVICE_TIMEOUT_MS, 10) || 5000;
  }

  /**
   * Updates base configuration dynamically (useful in tests/runtime)
   */
  configure({ url, timeoutMs }) {
    if (url) this.baseUrl = url.replace(/\/+$/, '');
    if (timeoutMs) this.timeoutMs = timeoutMs;
  }

  /**
   * Internal helper for executing HTTP requests to the Python AI service
   * 
   * @param {string} endpoint - API path (e.g. '/health', '/api/v1/evacuation/route')
   * @param {string} method - 'GET' or 'POST'
   * @param {object} [body] - Request JSON body
   * @param {number} [customTimeoutMs] - Optional per-request timeout override
   * @returns {Promise<object>} Parsed JSON response
   */
  async _request(endpoint, method = 'GET', body = null, customTimeoutMs = null) {
    const url = `${this.baseUrl.replace(/\/+$/, '')}${endpoint}`;
    const timeout = customTimeoutMs || this.timeoutMs;
    const startTime = Date.now();

    const headers = {
      'Accept': 'application/json'
    };

    const options = {
      method,
      headers,
      signal: AbortSignal.timeout(timeout)
    };

    if (body && method !== 'GET' && method !== 'HEAD') {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }

    logger.debug(`[AI Client] Starting ${method} ${url}`);

    try {
      const response = await fetch(url, options);
      const duration = Date.now() - startTime;
      logger.debug(`[AI Client] Completed ${method} ${url} in ${duration}ms with status ${response.status}`);

      let responseData;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        const text = await response.text();
        try {
          responseData = JSON.parse(text);
        } catch {
          responseData = { raw: text };
        }
      }

      if (!response.ok) {
        const errorMessage = responseData?.error?.message || responseData?.detail || `AI service returned HTTP ${response.status}`;
        const errorCode = responseData?.error?.code || (response.status === 404 ? 'AI_RESOURCE_NOT_FOUND' : 'AI_SERVICE_ERROR');
        
        const error = new Error(errorMessage);
        error.statusCode = response.status >= 500 ? 502 : response.status;
        error.code = errorCode;
        error.details = responseData;
        throw error;
      }

      return responseData;
    } catch (err) {
      const duration = Date.now() - startTime;

      if (err.name === 'TimeoutError' || err.name === 'AbortError') {
        logger.error(`[AI Client] Request to ${url} timed out after ${timeout}ms`);
        const timeoutError = new Error(`AI service request timed out after ${timeout}ms`);
        timeoutError.statusCode = 504;
        timeoutError.code = 'AI_TIMEOUT';
        throw timeoutError;
      }

      if (err.code === 'ECONNREFUSED' || err.cause?.code === 'ECONNREFUSED' || err.message?.includes('fetch failed')) {
        logger.warn(`[AI Client] AI service unavailable at ${this.baseUrl} (${duration}ms)`);
        const unavailableError = new Error('AI service is currently unavailable');
        unavailableError.statusCode = 503;
        unavailableError.code = 'AI_SERVICE_UNAVAILABLE';
        throw unavailableError;
      }

      // Re-throw already formatted error
      throw err;
    }
  }

  /**
   * Health check to verify Python FastAPI availability
   * @returns {Promise<{available: boolean, service: string, details: object}>}
   */
  async checkHealth() {
    try {
      const res = await this._request('/health', 'GET', null, 3000);
      return {
        available: true,
        service: res.service || 'evacuai-ai-service',
        details: res
      };
    } catch (err) {
      logger.warn(`[AI Client] Health check failed: ${err.message}`);
      return {
        available: false,
        service: 'evacuai-ai-service',
        error: err.message
      };
    }
  }

  /**
   * Request optimal evacuation route from the Python AI Service
   * 
   * @param {object} params
   * @param {object} params.building - Python BuildingData model
   * @param {string} params.startNode - Start node ID
   * @param {Array<string>} params.exits - Array of target exit node IDs
   * @param {Array<object>} [params.hazards] - Active hazard list
   * @param {Array<object>} [params.occupancy] - Occupancy list
   * @param {string} [params.algorithm='astar'] - 'astar' or 'dijkstra'
   * @returns {Promise<object>} Evacuation calculation result
   */
  async calculateEvacuationRoute({ building, startNode, exits, hazards = [], occupancy = [], algorithm = 'astar' }) {
    const payload = {
      building,
      startNode,
      exits,
      hazards,
      occupancy,
      algorithm: algorithm === 'dijkstra' ? 'dijkstra' : 'astar'
    };

    logger.info(`[AI Client] Requesting evacuation route: start=${startNode}, exits=[${exits.join(', ')}], algo=${payload.algorithm}`);
    return await this._request('/api/v1/evacuation/route', 'POST', payload);
  }

  /**
   * Parse single or multi-floor floorplan detection into BuildingData
   * 
   * @param {object} payload - FloorplanParseRequest (detection or multiFloorDetection)
   * @returns {Promise<object>} Parsed BuildingData response
   */
  async parseFloorplan(payload) {
    logger.info(`[AI Client] Requesting floorplan parsing`);
    return await this._request('/api/v1/floorplan/parse', 'POST', payload);
  }
}

module.exports = new AiService();
