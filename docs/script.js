import {
    saveReportToFirebase,
    loadReports
} from "./firebase.js";
let voltageChart;
let expandedChart;
let faultHistory = JSON.parse(localStorage.getItem("faultHistory")) || [];
let graphHistory = JSON.parse(localStorage.getItem("graphHistory")) || [];
let lastSensorData = null;
let isAnalyzing = false;
async function analyze() {
    if (isAnalyzing) return;
    isAnalyzing = true;

    let voltage = document.getElementById("voltage").value;
    let current = document.getElementById("current").value;
    let temperature = document.getElementById("temperature").value;
    let smoke = document.getElementById("smoke").value;

    if (!voltage || !current || !temperature || !smoke) {
        alert("Please enter all values");
        return;
        
    }

    try {

        document.getElementById("loading").style.display = "block";
        updateAlertStatus("sending");
        document.getElementById("aiStatus").textContent = "Status :Thinking";
        document.getElementById("systemStatus").textContent = "Analyzing...";
        document.getElementById("aiDot").className = "thinking-dot";
        document.getElementById("aiNavStatus").textContent = "THINKING";

        let response = await fetch("http://127.0.0.1:5000/analyze", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                voltage: voltage,
                current: current,
                temperature: temperature,
                smoke: smoke
            })
        });

        let data = await response.json();
        let aiResponse = data.response;
        let systemStatus = data.response;
        const aiReport = generateAIReport(
    voltage,
    current,
    temperature,
    smoke,
    data.response
);
        await saveReportToFirebase({
    voltage: voltage,
    current: current,
    temperature: temperature,
    smoke: smoke,
    aiReport: aiReport,
    status: systemStatus
});
        const currentTime = new Date().toLocaleTimeString();

faultHistory.unshift({

    time: currentTime,

    voltage: voltage,

    current: current,

    temperature: temperature,

    smoke: smoke,

    status: data.response,

    aiReport: generateAIReport(
        voltage,
        current,
        temperature,
        smoke,
        data.response
    )

});

// Keep only the latest 20 records
if (faultHistory.length > 200) {
    faultHistory.pop();
}
// Save fault history permanently
localStorage.setItem(
    "faultHistory",
    JSON.stringify(faultHistory)
);
        if (voltageChart) {

    const now = new Date().toLocaleTimeString();

voltageChart.data.labels.push(now);

    // Voltage (Yellow)
    voltageChart.data.datasets[0].data.push(Number(voltage));

    // Current (Blue)
    voltageChart.data.datasets[1].data.push(Number(current));

    // Temperature (Red)
    voltageChart.data.datasets[2].data.push(Number(temperature));

    // Smoke (Green)
    let smokeValue = smoke.toLowerCase() === "normal" ? 0 : 1;
    voltageChart.data.datasets[3].data.push(smokeValue);

    // Keep only the last 10 readings
    if (voltageChart.data.labels.length > 10) {

        voltageChart.data.labels.shift();

        voltageChart.data.datasets[0].data.shift();
        voltageChart.data.datasets[1].data.shift();
        voltageChart.data.datasets[2].data.shift();
        voltageChart.data.datasets[3].data.shift();
    }

    voltageChart.update();
}
        


        document.getElementById("output").textContent = data.response;
        graphHistory.push({

    time: new Date().getTime(),

    voltage: Number(voltage),

    current: Number(current),

    temperature: Number(temperature),

    smoke: smoke === "Detected" ? 1 : 0

});

// Keep only last 2 hours
graphHistory = graphHistory.filter(item =>
    new Date().getTime() - item.time <= 2 * 60 * 60 * 1000
);

// Save to browser
localStorage.setItem(
    "graphHistory",
    JSON.stringify(graphHistory)
);
if (voltageChart) {

    voltageChart.data.labels = graphHistory.map(item =>
        new Date(item.time).toLocaleTimeString()
    );

    voltageChart.data.datasets[0].data = graphHistory.map(item => item.voltage);

    voltageChart.data.datasets[1].data = graphHistory.map(item => item.current);

    voltageChart.data.datasets[2].data = graphHistory.map(item => item.temperature);

    voltageChart.data.datasets[3].data = graphHistory.map(item => item.smoke);

    voltageChart.update();

}
        document.getElementById("aiDot").className = "online-dot";
        document.getElementById("aiNavStatus").textContent = "ONLINE";
        const badge = document.getElementById("safetyBadge");

const text = data.response.toLowerCase();

if (text.includes("danger")) {

    badge.className = "danger";
    badge.innerHTML = "DANGER";
    updateRelayStatus("off");

}
else if (text.includes("warning")) {

    badge.className = "warning";
    badge.innerHTML = "WARNING";
    updateRelayStatus("on");

}
else {

    badge.className = "safe";
    badge.innerHTML = "SAFE";
    updateRelayStatus("on");

}


        document.getElementById("loading").style.display = "none";
        document.getElementById("aiStatus").textContent = "Status : Ready";
        document.getElementById("systemStatus").textContent = "Analysis Complete";
        updateAlertStatus("ready");
        isAnalyzing = false;

    } catch (error) {
        console.log(error);
console.log(error.stack);
console.error(error);
        
        document.getElementById("loading").style.display = "none";
        document.getElementById("aiStatus").textContent = "Status : Error";
        document.getElementById("systemStatus").textContent = "Connection Error";
        document.getElementById("aiDot").className = "offline-dot";
        document.getElementById("aiNavStatus").textContent = "OFFLINE";
        updateAlertStatus("failed");
        
    }
}
// ===============================
// Internet Status
// ===============================

function updateInternetStatus() {

    const dot = document.getElementById("netDot");
    const text = document.getElementById("netStatus");

    if (navigator.onLine) {

        dot.className = "online-dot";
        text.textContent = "ONLINE";

    } else {

        dot.className = "offline-dot";
        text.textContent = "OFFLINE";

    }

}

window.addEventListener("online", updateInternetStatus);
window.addEventListener("offline", updateInternetStatus);

updateInternetStatus();
// ===============================
// ESP32 Status
// ===============================

function updateESPStatus(isConnected) {

    const dot = document.getElementById("espDot");
    const text = document.getElementById("espStatus");

    if (isConnected) {

        dot.className = "online-dot";
        text.textContent = "CONNECTED";

    } else {

        dot.className = "offline-dot";
        text.textContent = "NOT CONNECTED";

    }

}
// ===============================
// Alert Service Status
// ===============================

function updateAlertStatus(status) {

    const dot = document.getElementById("alertDot");
    const text = document.getElementById("alertStatus");

    if (status === "ready") {

        dot.className = "online-dot";
        text.textContent = "READY";

    }

    else if (status === "sending") {

        dot.className = "thinking-dot";
        text.textContent = "SENDING...";

    }

    else {

        dot.className = "offline-dot";
        text.textContent = "FAILED";

    }

}
// ===============================
// Check ESP32 Status Automatically
// ===============================

async function checkESP32Status() {
    try {
        let response = await fetch("http://127.0.0.1:5000/esp32-status");
        let data = await response.json();

        updateESPStatus(data.connected);

        // Update sensor values automatically
        if (data.connected && data.data) {
            document.getElementById("voltage").value = data.data.voltage;
            document.getElementById("current").value = data.data.current;
            document.getElementById("temperature").value = data.data.temperature;
            document.getElementById("smoke").value = data.data.smoke;
            let currentData = JSON.stringify(data.data);

if (currentData !== lastSensorData) {
    lastSensorData = currentData;
    analyze();
}
            //analyze(); 
        }

    } catch (error) {
        updateESPStatus(false);
    }
}

// Check immediately
checkESP32Status();

// Check every 3 seconds
setInterval(checkESP32Status, 3000);
function updateRelayStatus(status) {

    const relayText = document.getElementById("relayStatus");
    const relayDot = document.getElementById("relayDot");

    if (status === "on") {
        relayText.innerHTML = "POWER ON";
        relayDot.style.background = "#00ff00";
    } else {
        relayText.innerHTML = "POWER OFF";
        relayDot.style.background = "red";
    }
}
// ===============================
// Command Center
// ===============================

function toggleCommandCenter() {

    const panel = document.getElementById("commandCenter");
    const overlay = document.getElementById("overlay");

    panel.classList.toggle("active");
    overlay.classList.toggle("active");

    if(panel.classList.contains("active")){
        document.body.style.overflow = "hidden";
    }else{
        document.body.style.overflow = "auto";
    }
}


// ===============================
// Live Sensor Graphs
// ===============================

function showGraphs() {

    document.getElementById("commandContent").innerHTML = `

        <h2>📈 Live Sensor Graphs</h2>

        <div class="graph-card">
            <h3>Electrical Parameters(Live)</h3>
            <canvas id="voltageChart" onclick="openGraphModal()"></canvas>
        </div>

    `;

    const ctx = document.getElementById("voltageChart").getContext("2d");

    voltageChart=new Chart(ctx, {
        type: "line",
        data: {
            labels: graphHistory.map(item =>
    new Date(item.time).toLocaleTimeString()
),
            datasets: [

{
    label: "Voltage (V)",
    data: graphHistory.map(item => item.voltage),
    borderColor: "#FFD700",
    backgroundColor: "transparent",
    borderWidth: 3,
    tension: 0.4
},

{
    label: "Current (A)",
    data: graphHistory.map(item => item.current),
    borderColor: "#00BFFF",
    backgroundColor: "transparent",
    borderWidth: 3,
    tension: 0.4
},

{
    label: "Temperature (°C)",
    data: graphHistory.map(item => item.temperature),
    borderColor: "#FF3B30",
    backgroundColor: "transparent",
    borderWidth: 3,
    tension: 0.4
},

{
    label: "Smoke",
    data: graphHistory.map(item => item.smoke),
    borderColor: "#32CD32",
    backgroundColor: "transparent",
    borderWidth: 3,
    tension: 0.4
}

]
        },
        options: {
            responsive: true,
           plugins: {
    legend: {
        labels: {
            color: "white",
            font: {
                size: 13
            }
        }
    },

    tooltip: {
        enabled: true,
        backgroundColor: "#111827",
        titleColor: "#00d4ff",
        bodyColor: "white",
        borderColor: "#00d4ff",
        borderWidth: 1
    }
},
            scales: {
                x: {
                    ticks: {
                        color: "white"
                    }
                },
                y: {
                    ticks: {
                        color: "white"
                    }
                }
            }
        }
    });

}
function showHistory() {

    let historyHTML = `<h2>📜 Analysis History</h2>`;

    faultHistory.forEach((item,index) => {

        let color = "#22c55e";   // SAFE (Green)

        if(item.status.toLowerCase().includes("warning"))
            color = "#facc15";   // Yellow

        if(item.status.toLowerCase().includes("danger"))
            color = "#ef4444";   // Red

        historyHTML += `

        <div class="history-card ${item.status.toLowerCase().replace(/[^a-z]/g,'')}">

            <div class="history-time">
                🕒 ${item.time}
            </div>

            <div class="history-status">
                ${item.status}
            </div>

            <hr>

            <p>⚡ Voltage : ${item.voltage} V</p>

            <p>🔋 Current : ${item.current} A</p>

            <p>🌡 Temperature : ${item.temperature} °C</p>

            <p>💨 Smoke : ${item.smoke}</p>
            <button onclick="showSavedAIReport(${index})" class="ai-btn">
    🤖 View AI Report
</button>

        </div>

        `;

    });

    document.getElementById("commandContent").innerHTML = historyHTML;

}
function generateAIReport(voltage, current, temperature, smoke, status) {

    let risk = "LOW";
    let confidence = "98%";
    let faultType = "No Fault";
    let cause = "System operating normally.";
    let recommendation = "Continue monitoring.";

    if (status.toLowerCase().includes("danger")) {

        risk = "HIGH";
        confidence = "99%";
        faultType = "Critical Electrical Fault";
        cause = "High temperature or smoke detected.";
        recommendation =
            "• Turn OFF power immediately\n" +
            "• Inspect wiring\n" +
            "• Check relay\n" +
            "• Restart only after fixing the fault";

    }

    else if (status.toLowerCase().includes("warning")) {

        risk = "MEDIUM";
        confidence = "95%";
        faultType = "Overheating Warning";
        cause = "Temperature is above the safe limit.";
        recommendation =
            "• Reduce electrical load\n" +
            "• Monitor temperature\n" +
            "• Inspect ventilation";

    }

    return {
        risk,
        confidence,
        faultType,
        cause,
        recommendation
    };

}
function showAIReport() {

    const report = document.getElementById("output").textContent;

    let risk = "LOW";
    let confidence = "98%";
    let faultType = "No Fault";
    let cause = "System operating normally.";
    let recommendation = "Continue monitoring.";

    if (report.toLowerCase().includes("danger")) {

        risk = "HIGH";
        confidence = "99%";
        faultType = "Critical Electrical Fault";
        cause = "Possible overheating or smoke detected.";
        recommendation = `
        ✔ Turn OFF power immediately<br>
        ✔ Inspect wiring<br>
        ✔ Check relay and load<br>
        ✔ Do not restart until fault is cleared`;

    }

    else if (report.toLowerCase().includes("warning")) {

        risk = "MEDIUM";
        confidence = "95%";
        faultType = "Overheating Warning";
        cause = "Temperature is above the safe limit.";
        recommendation = `
        ✔ Reduce electrical load<br>
        ✔ Monitor temperature<br>
        ✔ Inspect ventilation`;

    }

    document.getElementById("commandContent").innerHTML = `

        <h2>🤖 AI Analytics Report</h2>

        <div class="ai-report-card">

            <h3>⚠ Fault Type</h3>
            <p>${faultType}</p>

            <h3>📊 Risk Level</h3>
            <p>${risk}</p>

            <h3>🔍 Possible Cause</h3>
            <p>${cause}</p>

            <h3>🛠 Recommended Action</h3>
            <p>${recommendation}</p>

            <h3>🧠 AI Confidence</h3>
            <p>${confidence}</p>

        </div>

    `;

}
function showSavedAIReport(index){

    const report = faultHistory[index].aiReport;

    document.getElementById("commandContent").innerHTML = `

        <h2>🤖 AI Analytics Report</h2>

       <div class="ai-report-card" style="padding-bottom:40px;">
            <h3>⚠ Fault Type</h3>
            <p>${report.faultType}</p>

            <h3>📊 Risk Level</h3>
            <p>${report.risk}</p>

            <h3>🔍 Possible Cause</h3>
            <p>${report.cause}</p>

            <h3>🛠 Recommendation</h3>
            <p style="white-space:pre-line;">
                ${report.recommendation}
            </p>

            <h3>🧠 AI Confidence</h3>
            <p>${report.confidence}</p>

            <br>

            <button class="menu-btn" onclick="showHistory()">
                ⬅ Back to History
            </button>

        </div>

    `;

}
async function downloadPDF() {

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(0, 102, 204);
    doc.text("VoltGuard AI", 20, 20);

    doc.setFontSize(15);
    doc.setTextColor(0, 0, 0);
    doc.text("Electrical Safety Analysis Report", 20, 30);

    doc.setFontSize(11);
    doc.text(
        "Generated: " + new Date().toLocaleString(),
        20,
        40
    );

    let y = 55;

    let safe = 0;
    let warning = 0;
    let danger = 0;

    faultHistory.forEach((item, index) => {

        if (y > 260) {
            doc.addPage();
            y = 20;
        }

        if (item.status === "SAFE") safe++;
        else if (item.status === "WARNING") warning++;
        else if (item.status === "DANGER") danger++;

        doc.setFontSize(14);
        doc.text("Analysis " + (index + 1), 20, y);
        y += 8;

        doc.setFontSize(11);

        doc.text("Time : " + item.time, 20, y);
        y += 7;

        doc.text("Voltage : " + item.voltage + " V", 20, y);
        y += 7;

        doc.text("Current : " + item.current + " A", 20, y);
        y += 7;

        doc.text("Temperature : " + item.temperature + " °C", 20, y);
        y += 7;

        doc.text("Smoke : " + item.smoke, 20, y);
        y += 7;

        doc.text("Status : " + item.status, 20, y);
        y += 7;

        doc.text("Risk : " + item.aiReport.risk, 20, y);
        y += 7;

        doc.text("Fault : " + item.aiReport.faultType, 20, y);
        y += 7;

        doc.text("Cause : " + item.aiReport.cause, 20, y);
        y += 7;

        doc.text("Confidence : " + item.aiReport.confidence, 20, y);
        y += 7;

        const recommendation = doc.splitTextToSize(
            "Recommendation: " + item.aiReport.recommendation,
            170
        );

        doc.text(recommendation, 20, y);

        y += recommendation.length * 6 + 10;

        doc.line(20, y - 5, 190, y - 5);

    });

    if (y > 220) {
        doc.addPage();
        y = 20;
    }

    doc.setFontSize(16);
    doc.text("Summary", 20, y);

    y += 12;

    doc.setFontSize(12);

    doc.text("Total Analyses : " + faultHistory.length, 20, y);
    y += 8;

    doc.text("SAFE : " + safe, 20, y);
    y += 8;

    doc.text("WARNING : " + warning, 20, y);
    y += 8;

    doc.text("DANGER : " + danger, 20, y);

    doc.save("VoltGuard_AI_Report.pdf");

}      
function openGraphModal() {

    document.getElementById("graphModal").style.display = "flex";

    const ctx = document.getElementById("expandedChart").getContext("2d");

    if(expandedChart){
        expandedChart.destroy();
    }

    expandedChart = new Chart(ctx,{

        type:"line",

        data: JSON.parse(JSON.stringify(voltageChart.data)),

        options: JSON.parse(JSON.stringify(voltageChart.options))

    });

}     
function closeGraphModal(){

    document.getElementById("graphModal").style.display = "none";

}
function openPopup(){

    document.getElementById("downloadPopup").style.display="flex";

}

function closePopup(){

    document.getElementById("downloadPopup").style.display="none";

}

function confirmDownload(){

    closePopup();

    downloadPDF();

}
window.analyze=analyze;
async function fetchHistoryFromFirebase() {
    try {
        const reports = await loadReports();
        faultHistory = reports.reverse();
        showHistory();
        isAnalyzing = false;
    } catch (error) {
        console.error("Error loading reports:", error);
    }
}
function renderFaultHistory() {
    console.log(faultHistory);
}
fetchHistoryFromFirebase();
window.toggleCommandCenter = toggleCommandCenter;
window.showGraphs = showGraphs;
window.showHistory = showHistory;
window.openPopup = openPopup;
window.closePopup = closePopup;
window.confirmDownload = confirmDownload;
window.openGraphModal = openGraphModal;
window.closeGraphModal = closeGraphModal;
window.showSavedAIReport = showSavedAIReport;