import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './app.js';

createRoot(document.getElementById('app')).render(React.createElement(App));
