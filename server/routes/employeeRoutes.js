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
const { authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').post(authorize('Super Admin', 'HR Manager', 'HR Staff'), registerEmployee).get(getAllEmployees);

router
  .route('/:id')
  .get(validateObjectId('id'), getEmployeeById)
  .put(validateObjectId('id'), authorize('Super Admin', 'HR Manager', 'HR Staff'), updateEmployee)
  .delete(validateObjectId('id'), authorize('Super Admin', 'HR Manager'), softDeleteEmployee);

router.patch(
  '/:id/status',
  validateObjectId('id'),
  authorize('Super Admin', 'HR Manager'),
  updateEmployeeStatus
);

module.exports = router;
