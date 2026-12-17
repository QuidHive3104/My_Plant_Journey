// Shared TensorFlow.js helpers for the plant AI (used by DrPlant chat page).
// The models live in frontend/public/models/{species,disease}.
import * as tf from '@tensorflow/tfjs';

export const IMG = 160;
export const CONFIDENCE_MIN = 0.7;

// same maths as training: mobilenet_v2.preprocess_input -> x/127.5 - 1
export function toTensor(imgEl) {
  return tf.browser
    .fromPixels(imgEl)
    .resizeNearestNeighbor([IMG, IMG])
    .toFloat()
    .div(127.5)
    .sub(1)
    .expandDims();
}

export async function loadModel(path) {
  const model = await tf.loadLayersModel(`${path}/model.json`);
  const names = await (await fetch(`${path}/class_names.json`)).json();
  return { model, names };
}

export function topK(probs, names, k = 3) {
  return Array.from(probs)
    .map((p, i) => ({ label: names[i], p }))
    .sort((a, b) => b.p - a.p)
    .slice(0, k);
}

// "Corn_(maize)___Common_rust_" -> "Common rust"
// "Tomato___Late_blight"         -> "Late blight"
export function diseaseLabel(label) {
  const raw = label.includes('___') ? label.split('___')[1] : label;
  const txt = raw.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  return txt ? txt.charAt(0).toUpperCase() + txt.slice(1) : label;
}

// Run a throwaway prediction so the first real photo is not slow (WebGL shader compile).
export async function warmUp(model) {
  const dummy = tf.zeros([1, IMG, IMG, 3]);
  const p = model.predict(dummy);
  await p.data();
  dummy.dispose();
  p.dispose();
}

// Load an image File into an <img> element that tf.browser.fromPixels can read.
export function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => reject(new Error('Could not read this image file.'));
    img.src = url;
  });
}
