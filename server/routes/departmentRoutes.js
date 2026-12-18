const express = require('express');
const {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const validateObjectId = require('../middleware/validateObjectId');
const { authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/').post(authorize('Super Admin', 'HR Manager', 'HR Staff'), createDepartment).get(getAllDepartments);

router
  .route('/:id')
  .get(validateObjectId('id'), getDepartmentById)
  .put(validateObjectId('id'), authorize('Super Admin', 'HR Manager', 'HR Staff'), updateDepartment)
  .delete(validateObjectId('id'), authorize('Super Admin', 'HR Manager'), deleteDepartment);

module.exports = router;
