import './style.css';
import { shareOfGain, benchmarkGrid } from './charts/scaling.js';

shareOfGain(document.getElementById('share'));
benchmarkGrid(document.getElementById('benchmarks'));
