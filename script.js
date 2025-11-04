// ELEMENTS
// Grab references to all the HTML elements we need
const imageUpload = document.getElementById('imageUpload'); // File input for image upload
const preview = document.getElementById('preview');       // <img> element to preview uploaded image
const webcamElement = document.getElementById('webcam');  // <video> element for webcam stream
const startWebcamBtn = document.getElementById('startWebcam'); // Button to start webcam
const stopWebcamBtn = document.getElementById('stopWebcam');   // Button to stop webcam
const resultsContainer = document.getElementById('resultsContainer'); // Container for predictions
const loader = document.getElementById('loader');         // Loader overlay element

// VARIABLES 
let model;                 // TensorFlow MobileNet model
let webcamStream = null;    // Stores MediaStream from webcam
let lastTopPrediction = ''; // Stores last top prediction to reduce shaking

//  HELPER FUNCTIONS 

// Show loader overlay with optional custom text
function showLoader(text = "Loading AI model...") {

  loader.style.display = "flex";                         // Make loader visible
  document.getElementById('loaderText').innerText = text; // Set loader text
}

// Hide loader overlay
function hideLoader() {

  loader.style.display = "none";
}

// Display predictions in the results container
function displayPredictions(predictions) {

  resultsContainer.innerHTML = ''; // Clear previous predictions

  // Show top 3 predictions with confidence bars
  predictions.slice(0,3).forEach(pred => {

    const div = document.createElement('div');

    div.className = 'prediction';
    div.innerHTML = `
      <i class="fa-solid fa-lightbulb"></i>
      <span>${pred.className}</span>
      <div class="confidenceContainer">
        <div class="confidenceBar" style="width:${(pred.probability*100).toFixed(2)}%"></div>
      </div>
    `;

    resultsContainer.appendChild(div);
  });
}

// LOAD AI MODEL

// Show loader while model is loading
showLoader();

// Load the pre-trained MobileNet model from TensorFlow.js
mobilenet.load().then(m => {

  model = m;     // Store the loaded model in the 'model' variable
  hideLoader();  // Hide loader once model is ready
});

// IMAGE UPLOAD 

// Event listener for file input change (when user uploads an image)
imageUpload.addEventListener('change', async (event) => {

  const file = event.target.files[0]; // Get uploaded file

  if (!file){
    return;
  } 

  // Stop webcam if running, to avoid conflicts
  if (webcamStream) {
    stopWebcam();
  }

  // Use FileReader to read the uploaded image as a data URL
  const reader = new FileReader();

  reader.onload = async () => {

    preview.src = reader.result;    // Set the <img> preview source
    preview.style.display = "block"; // Show the image preview
    webcamElement.style.display = "none"; // Hide webcam if visible

    // Show loader while analyzing image
    showLoader("Analyzing image...");

    await new Promise(r => setTimeout(r, 500)); // Small delay for smooth UI

    // Classify image using MobileNet model
    const predictions = await model.classify(preview);

    displayPredictions(predictions); // Show predictions
    hideLoader();                    // Hide loader
  };

  reader.readAsDataURL(file); // Start reading the uploaded image
});

// WEBCAM FUNCTIONS 

// Start the webcam stream
async function startWebcam() {

  preview.style.display = "none"; // Hide any uploaded image
  imageUpload.value = null;       // Clear file input

  webcamElement.style.display = "block"; // Show video element
  startWebcamBtn.style.display = "none"; // Hide start button
  stopWebcamBtn.style.display = "inline-block"; // Show stop button

  // Access the webcam stream
  webcamStream = await navigator.mediaDevices.getUserMedia({ video: true });
  webcamElement.srcObject = webcamStream; // Set stream to <video> element

  lastTopPrediction = '';  // Reset last prediction to reduce shaking
  predictWebcam();         // Start live prediction loop
}

// Stop the webcam stream
function stopWebcam() {

  if (webcamStream) {
    // Stop all tracks (camera feed)
    webcamStream.getTracks().forEach(track => track.stop());
    webcamStream = null;
  }

  webcamElement.style.display = "none";  // Hide video element
  startWebcamBtn.style.display = "inline-block"; // Show start button
  stopWebcamBtn.style.display = "none";         // Hide stop button
  resultsContainer.innerHTML = '';             // Clear predictions
}

// Predict continuously from webcam feed
async function predictWebcam() {

  if (!model || !webcamStream) {
     return; // Stop if model or webcam not ready
  }

  const predictions = await model.classify(webcamElement); // Predict using video frame
  const top = predictions[0];  // Get top prediction

  // Update predictions only if top prediction changed (reduces shaking effect)
  if (top.className !== lastTopPrediction) {
    displayPredictions(predictions);
    lastTopPrediction = top.className;
  }

  requestAnimationFrame(predictWebcam); // Repeat using animation frame for smooth updates
}

// BUTTON EVENT LISTENERS
startWebcamBtn.addEventListener('click', startWebcam); // Start webcam on click
stopWebcamBtn.addEventListener('click', stopWebcam);   // Stop webcam on click
