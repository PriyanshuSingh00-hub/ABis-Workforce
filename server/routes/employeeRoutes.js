const express = require('express');
const {
  registerEmployee,
  getAllEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  softDeleteEmployee,
} = require('../controllers/employeeController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').post(registerEmployee).get(getAllEmployees);

router
  .route('/:id')
  .get(validateObjectId('id'), getEmployeeById)
  .put(validateObjectId('id'), updateEmployee)
  .delete(validateObjectId('id'), softDeleteEmployee);

router.patch('/:id/status', validateObjectId('id'), updateEmployeeStatus);

module.exports = router;
