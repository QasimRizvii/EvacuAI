/**
 * Health Controller
 */
const { successResponse } = require('../utils/response');

const getHealth = (req, res) => {
  res.status(200).json(successResponse(null, 'EvacuAI backend is running'));
};

module.exports = {
  getHealth
};
