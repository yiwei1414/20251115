let quizTable; 
let allQuestions = []; 
let selectedQuestions = []; 
const TOTAL_QUESTIONS = 10;
let currentQuestionIndex = 0; 
let score = 0; 
let quizState = 'cover'; 
let selectedAnswer = null; 
let feedbackStartTime = 0; 
const FEEDBACK_DURATION = 1500; 

let stars = []; 
const NUM_STARS = 40; 
let canvasWidth, canvasHeight; 

// === Star 類別 (保持不變) ===
class Star {
    constructor() {
        this.x = random(windowWidth);
        this.y = random(windowHeight);
        this.size = random(3, 6); 
        this.speedX = random(-0.2, 0.2); 
        this.speedY = random(-0.2, 0.2); 
        this.alpha = random(150, 255); 
        this.color = color(255, 255, 255, this.alpha);
    }
    
    update() {
        this.x += this.speedX;
        this.y += this.speedY;

        if (this.x > canvasWidth || this.x < 0) {
            this.x = this.x > canvasWidth ? 0 : canvasWidth;
        }
        if (this.y > canvasHeight || this.y < 0) {
            this.y = this.y > canvasHeight ? 0 : canvasHeight;
        }
    }

    display() {
        noStroke();
        fill(this.color);
        ellipse(this.x, this.y, this.size, this.size);
    }
}

// === 窗口尺寸調整函式 (畫布尺寸佔滿整個視窗) ===
function setCanvasSize() {
    canvasWidth = windowWidth;
    canvasHeight = windowHeight;
    
    if (typeof canvas === 'undefined') {
        createCanvas(canvasWidth, canvasHeight);
    } else {
        resizeCanvas(canvasWidth, canvasHeight);
    }
}

function windowResized() {
    setCanvasSize();
}

// === 動態文字大小調整函式 ===
function getDynamicTextSize(baseSize) {
    return map(canvasWidth, 500, 1500, baseSize * 0.7, baseSize * 1.3, true);
}


// === 載入資料 (preload) ===
function preload() {
    quizTable = loadTable('quiz_data.csv', 'csv', 'header');
}

// === 設定 (setup) ===
function setup() {
    setCanvasSize(); 
    // 全局對齊仍然是 CENTER/CENTER，用於單行文本和選項
    textAlign(CENTER, CENTER); 
    
    for (let i = 0; i < NUM_STARS; i++) {
        stars.push(new Star());
    }
    
    let rows = quizTable.getRows();
    for (let r = 0; r < rows.length; r++) {
        let questionObj = {
            question: rows[r].getString('question'),
            options: [
                rows[r].getString('optionA'),
                rows[r].getString('optionB'),
                rows[r].getString('optionC'),
                rows[r].getString('optionD') 
            ],
            correctAnswer: rows[r].getString('correctAnswer')
        };
        allQuestions.push(questionObj);
    }
    
    selectAndShuffleQuestions();
}

function selectAndShuffleQuestions() {
    selectedQuestions = [];
    
    let p5Questions = allQuestions.slice(0, 5);
    let generalQuestions = allQuestions.slice(5);

    p5Questions = shuffle(p5Questions);
    
    let neededGeneral = TOTAL_QUESTIONS - p5Questions.length;
    let selectedGeneral = shuffle(generalQuestions).slice(0, neededGeneral);
    
    selectedQuestions = p5Questions.concat(selectedGeneral);
}


// === 繪圖 (draw) ===
function draw() {
    drawGradientBackground(color(255, 105, 180), color(255, 220, 230)); 
    drawStars(); 
    
    if (quizState === 'cover') {
        drawCoverScreen();
    } else if (quizState === 'quiz' || quizState === 'feedback') {
        drawQuizScreen();
    } else if (quizState === 'result') {
        drawResultScreen();
    }
    
    // 繪製分數和題號 (角落資訊)
    if (quizState !== 'cover' && quizState !== 'result') {
        textSize(getDynamicTextSize(18));
        
        textAlign(LEFT, TOP); 
        fill(50);
        text(`分數: ${score}`, canvasWidth * 0.03, canvasHeight * 0.03); 
        
        textAlign(RIGHT, TOP);
        text(`題號: ${currentQuestionIndex + 1} / ${TOTAL_QUESTIONS}`, canvasWidth * 0.97, canvasHeight * 0.03); 
        
        // 畫完後切回 CENTER/CENTER
        textAlign(CENTER, CENTER);
    }
}

function drawGradientBackground(c1, c2) {
    noFill();
    for (let y = 0; y < canvasHeight; y++) {
        let inter = map(y, 0, canvasHeight, 0, 1);
        let c = lerpColor(c1, c2, inter);
        stroke(c);
        line(0, y, canvasWidth, y);
    }
}

function drawStars() {
    for (let star of stars) {
        star.update();
        star.display();
    }
}

// === 繪製封面畫面 (完全響應式) ===
function drawCoverScreen() {
    let centerX = canvasWidth / 2;
    
    // 封面文字天然置中，因為它是單行文字
    textSize(getDynamicTextSize(64));
    fill(100, 0, 150); 
    text("p5.js 互動測驗", centerX, canvasHeight * 0.25);
    
    textSize(getDynamicTextSize(28));
    fill(50);
    text(`共 ${TOTAL_QUESTIONS} 題 (包含 5 題 p5.js 核心知識)`, centerX, canvasHeight * 0.4);

    // 開始按鈕 
    let buttonWidth = canvasWidth * 0.3; 
    let buttonHeight = canvasHeight * 0.1; 
    let startButtonX = centerX - buttonWidth / 2;
    let startButtonY = canvasHeight * 0.55;
    
    let buttonColor = color(150, 200, 255, 220); 
    
    if (mouseX > startButtonX && mouseX < startButtonX + buttonWidth &&
        mouseY > startButtonY && mouseY < startButtonY + buttonHeight) {
        buttonColor = color(100, 180, 255, 255); 
        cursor(HAND);
    } else {
        cursor(ARROW);
    }
    
    fill(buttonColor);
    stroke(0, 100);
    rect(startButtonX, startButtonY, buttonWidth, buttonHeight, 15);
    
    textSize(getDynamicTextSize(36));
    fill(0);
    text("開始測驗", centerX, startButtonY + buttonHeight / 2); 
}

// === 繪製測驗畫面 (題目文字強制置中修正) ===
function drawQuizScreen() {
    if (currentQuestionIndex >= selectedQuestions.length) return;

    let q = selectedQuestions[currentQuestionIndex];
    let centerX = canvasWidth / 2;
    let startY = canvasHeight * 0.15; 
    const questionBoxWidth = canvasWidth * 0.8; 
    const questionBoxHeight = canvasHeight * 0.2; 

    // 顯示題目
    textSize(getDynamicTextSize(24));
    fill(0, 50, 100);
    
    // *** 關鍵修正：將對齊方式切換為 LEFT，然後計算文本框的起始 X 座標 ***
    // 這樣可以確保整個文本框 (即換行文字組成的塊) 位於畫布中心
    textAlign(LEFT, CENTER); 
    let textStartX = centerX - questionBoxWidth / 2;
    
    text(q.question, textStartX, startY + questionBoxHeight/2, questionBoxWidth, questionBoxHeight); 
    
    // 畫完題目後，必須切換回 CENTER/CENTER，確保選項和下面的提示正確居中
    textAlign(CENTER, CENTER);

    // 繪製選項按鈕
    let buttonWidth = canvasWidth * 0.35; 
    let buttonHeight = canvasHeight * 0.08; 
    let buttonSpacing = canvasHeight * 0.02; 
    let numOptions = q.options.length;

    for (let i = 0; i < numOptions; i++) {
        let option = q.options[i];
        
        let col = i % 2; 
        let row = floor(i / 2); 
        
        let buttonX = centerX + (col === 0 ? -buttonWidth - buttonSpacing/2 : buttonSpacing/2);
        let buttonY = startY + questionBoxHeight + canvasHeight * 0.05 + row * (buttonHeight + buttonSpacing);

        let optionLabel = String.fromCharCode(65 + i) + '. ';

        let buttonColor = color(200, 220, 255, 180); 
        
        // ... (互動和回饋邏輯保持不變) ...
        if (quizState === 'quiz') {
            if (mouseX > buttonX && mouseX < buttonX + buttonWidth &&
                mouseY > buttonY && mouseY < buttonY + buttonHeight) {
                buttonColor = color(150, 200, 255, 200); 
                cursor(HAND);
            } else {
                cursor(ARROW);
            }
        }

        if (quizState === 'feedback') {
            cursor(ARROW);
            if (option === q.correctAnswer) {
                buttonColor = color(150, 255, 150, 220); 
            } else if (selectedAnswer === option) {
                buttonColor = color(255, 150, 150, 220); 
            } else {
                buttonColor = color(200, 220, 255, 100); 
            }
        }
        
        // 繪製按鈕
        fill(buttonColor);
        stroke(50, 100); 
        rect(buttonX, buttonY, buttonWidth, buttonHeight, 10); 

        // 顯示選項文字 (使用 CENTER/CENTER 確保選項文字在按鈕內置中)
        textSize(getDynamicTextSize(18));
        fill(0);
        text(optionLabel + option, buttonX + buttonWidth / 2, buttonY + buttonHeight / 2); 
    }
    
    // 答錯時顯示正確答案的提示 (位置響應式)
    if (quizState === 'feedback' && selectedAnswer !== q.correctAnswer) {
        textSize(getDynamicTextSize(22));
        fill(0, 150, 0); 
        text(`正確答案是：${q.correctAnswer}`, centerX, canvasHeight * 0.9); 
    }

    if (quizState === 'feedback' && millis() - feedbackStartTime > FEEDBACK_DURATION) {
        moveToNextQuestion();
    }
}

// === 繪製結果畫面 (完全響應式) ===
function drawResultScreen() {
    let centerX = canvasWidth / 2;
    let finalScore = score * (100 / TOTAL_QUESTIONS); 
    
    textAlign(CENTER, CENTER);
    
    let resultMessage = `🎉 測驗完成！`;
    let scoreDisplay = `您的答題分數是 ${score} / ${TOTAL_QUESTIONS}`;
    let finalGrade = `最終成績：${finalScore.toFixed(0)} 分`;
    let feedback = getFeedback(finalScore);

    // 顯示結果 (Y 座標使用百分比)
    textSize(getDynamicTextSize(36));
    fill(0, 100, 0);
    text(resultMessage, centerX, canvasHeight * 0.2);
    
    textSize(getDynamicTextSize(30));
    fill(50);
    text(scoreDisplay, centerX, canvasHeight * 0.3);
    
    textSize(getDynamicTextSize(48));
    fill(200, 0, 100); 
    text(finalGrade, centerX, canvasHeight * 0.45);

    // 顯示回饋用語 
    textSize(getDynamicTextSize(30));
    fill(50);
    text(feedback, centerX, canvasHeight * 0.6);
    
    // 重設按鈕 (尺寸和位置完全響應式)
    let restartButtonWidth = canvasWidth * 0.25; 
    let restartButtonHeight = canvasHeight * 0.08; 
    let restartButtonX = centerX - restartButtonWidth / 2;
    let restartButtonY = canvasHeight * 0.75; 
    
     let buttonColor = color(255, 180, 200);
     if (mouseX > restartButtonX && mouseX < restartButtonX + restartButtonWidth &&
        mouseY > restartButtonY && mouseY < restartButtonY + restartButtonHeight) {
        buttonColor = color(255, 210, 230); 
        cursor(HAND);
    } else {
        cursor(ARROW);
    }
    
    fill(buttonColor);
    stroke(50);
    rect(restartButtonX, restartButtonY, restartButtonWidth, restartButtonHeight, 10);
    textSize(getDynamicTextSize(24));
    fill(0);
    text("再測一次", centerX, restartButtonY + restartButtonHeight / 2);
}


// === 滑鼠點擊事件 / 流程控制 (使用響應式參數) ===
function mousePressed() {
    if (quizState === 'cover') {
        let centerX = canvasWidth / 2;
        let buttonWidth = canvasWidth * 0.3;
        let buttonHeight = canvasHeight * 0.1;
        let startButtonX = centerX - buttonWidth / 2;
        let startButtonY = canvasHeight * 0.55;

        if (mouseX > startButtonX && mouseX < startButtonX + buttonWidth &&
            mouseY > startButtonY && mouseY < startButtonY + buttonHeight) {
            quizState = 'quiz'; 
            score = 0;
            currentQuestionIndex = 0;
            selectAndShuffleQuestions(); 
        }
    } else if (quizState === 'quiz') {
        checkAnswer();
    } else if (quizState === 'result') {
        let centerX = canvasWidth / 2;
        let restartButtonWidth = canvasWidth * 0.25;
        let restartButtonHeight = canvasHeight * 0.08;
        let restartButtonX = centerX - restartButtonWidth / 2;
        let restartButtonY = canvasHeight * 0.75;

        if (mouseX > restartButtonX && mouseX < restartButtonX + restartButtonWidth &&
            mouseY > restartButtonY && mouseY < restartButtonY + restartButtonHeight) {
            resetQuiz();
        }
    }
}

function checkAnswer() {
    if (currentQuestionIndex >= selectedQuestions.length) return;

    let q = selectedQuestions[currentQuestionIndex];
    let centerX = canvasWidth / 2;
    let startY = canvasHeight * 0.15;
    const questionBoxHeight = canvasHeight * 0.2; 

    let buttonWidth = canvasWidth * 0.35;
    let buttonHeight = canvasHeight * 0.08;
    let buttonSpacing = canvasHeight * 0.02;
    let numOptions = q.options.length;

    for (let i = 0; i < numOptions; i++) {
        
        let col = i % 2; 
        let row = floor(i / 2); 
        
        let buttonX = centerX + (col === 0 ? -buttonWidth - buttonSpacing/2 : buttonSpacing/2);
        let buttonY = startY + questionBoxHeight + canvasHeight * 0.05 + row * (buttonHeight + buttonSpacing);

        if (mouseX > buttonX && mouseX < buttonX + buttonWidth &&
            mouseY > buttonY && mouseY < buttonY + buttonHeight) {
            
            selectedAnswer = q.options[i];
            
            if (selectedAnswer === q.correctAnswer) {
                score++;
            }
            
            quizState = 'feedback';
            feedbackStartTime = millis(); 
            
            return; 
        }
    }
}

function moveToNextQuestion() {
    selectedAnswer = null; 
    currentQuestionIndex++; 
    
    if (currentQuestionIndex >= TOTAL_QUESTIONS) {
        quizState = 'result'; 
    } else {
        quizState = 'quiz'; 
    }
}

function resetQuiz() {
    score = 0;
    currentQuestionIndex = 0;
    quizState = 'cover'; 
    selectedAnswer = null;
    feedbackStartTime = 0;
    cursor(ARROW);
}

function getFeedback(finalScore) {
    if (finalScore === 100) {
        return "💯 滿分！您是 p5.js 大師，知識儲備完美！💯";
    } else if (finalScore >= 90) {
        return "✨ 表現優異！您的 p5.js 知識非常穩固！";
    } else if (finalScore >= 70) {
        return "👍 非常好！掌握了大部分知識！";
    } else if (finalScore >= 50) {
        return "🧐 還不錯，針對錯誤的部分再加強練習會更好！";
    } else {
        return "💪 請不要灰心，多動手寫程式，繼續學習一定會進步！";
    }
}