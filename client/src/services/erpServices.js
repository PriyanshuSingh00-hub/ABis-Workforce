import api from './api';

export const dashboardService = {
  getOverview: async () => {
    const { data } = await api.get('/dashboard/overview');
    return data.data;
  },
};

export const employeeService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/employees', { params: cleanParams });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/employees/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/employees', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/employees/${id}`, payload);
    return data;
  },
  updateStatus: async (id, status) => {
    const { data } = await api.patch(`/employees/${id}/status`, { status });
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/employees/${id}`);
    return data;
  },
};

export const departmentService = {
  getAll: async () => {
    const { data } = await api.get('/departments');
    return data.data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/departments/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/departments', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/departments/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/departments/${id}`);
    return data;
  },
};

export const attendanceService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/attendance', { params: cleanParams });
    return data;
  },
  getSummary: async () => {
    const { data } = await api.get('/attendance/summary');
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/attendance', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/attendance/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/attendance/${id}`);
    return data;
  },
};

export const leaveService = {
  getAll: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/leaves', { params: cleanParams });
    return data;
  },
  getSummary: async () => {
    const { data } = await api.get('/leaves/summary');
    return data.data;
  },
  apply: async (payload) => {
    const { data } = await api.post('/leaves', payload);
    return data;
  },
  review: async (id, payload) => {
    const { data } = await api.patch(`/leaves/${id}/status`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/leaves/${id}`);
    return data;
  },
};

export const reportService = {
  getReport: async (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
    );
    const { data } = await api.get('/reports', { params: cleanParams });
    return data;
  },
};

export const settingService = {
  get: async () => {
    const { data } = await api.get('/settings');
    return data.data;
  },
  update: async (payload) => {
    const { data } = await api.put('/settings', payload);
    return data;
  },
};
