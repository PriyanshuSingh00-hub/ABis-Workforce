const express = require('express');
const {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');
const validateObjectId = require('../middleware/validateObjectId');

const router = express.Router();

router.route('/').post(createDepartment).get(getAllDepartments);

router
  .route('/:id')
  .get(validateObjectId('id'), getDepartmentById)
  .put(validateObjectId('id'), updateDepartment)
  .delete(validateObjectId('id'), deleteDepartment);

module.exports = router;
