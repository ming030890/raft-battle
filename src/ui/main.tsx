import { h, render } from 'preact';
import '../styles/main.css';
import { App } from './App.tsx';

const mount = document.getElementById('app');
if (mount) {
  render(<App />, mount);
}
