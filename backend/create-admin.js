
const axios = require('axios');

const API_URL = 'http://localhost:5001/api';

async function createAdmin() {
  try {
    const response = await axios.post(`${API_URL}/auth/register`, {
      name: 'Admin',
      email: 'prince7079@gmail.com',
      password: 'Prince7079@',
      role: 'admin',
      department: 'Administration'
    });
    console.log('Admin created successfully:', response.data);
  } catch (error) {
    if (error.response && error.response.status === 400) {
      console.log('Admin user already exists. You can login with:');
      console.log('Email: prince7079@gmail.com');
      console.log('Password: Prince7079@');
    } else {
      console.error('Error creating admin:', error.message);
    }
  }
}

createAdmin();
