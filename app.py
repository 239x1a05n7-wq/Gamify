from flask import Flask, render_template, jsonify, request
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
app = Flask(__name__)

# Initialize OpenAI Client (Groq Compatible)
ai_client = OpenAI(
    base_url="https://api.groq.com/openai/v1",
    api_key=os.environ.get("GROQ_API_KEY")
)

# Mock Persistent State
USER_STATE = {
    "xp": 12450,
    "level": 42,
    "completed_missions": []
}

# Predefined Skill Tree & Missions
SKILL_TREE = {
    "Frontend": [
        {"id": 1, "name": "Modern Components", "desc": "Implement efficient component patterns using the latest React standards.", "xp": 500},
        {"id": 2, "name": "Responsive Systems", "desc": "Architect complex, fluid layouts using Grid and Flexbox modules.", "xp": 350},
        {"id": 3, "name": "Interface Motion", "desc": "Create high-performance micro-interactions using GSAP industry standards.", "xp": 600}
    ],
    "Backend": [
        {"id": 4, "name": "Relational Modeling", "desc": "Design scalable database schemas and optimize complex SQL queries.", "xp": 550},
        {"id": 5, "name": "Secure API Design", "desc": "Implement robust authentication and high-availability gateway patterns.", "xp": 400},
        {"id": 6, "name": "Containerization", "desc": "Orchestrate microservices with Docker for consistent production environments.", "xp": 700}
    ],
    "AI": [
        {"id": 7, "name": "Neural Architecture", "desc": "Build and train multi-layer neural networks for advanced pattern recognition.", "xp": 800},
        {"id": 8, "name": "NLP Engineering", "desc": "Develop sophisticated language models and text processing pipelines.", "xp": 500},
        {"id": 9, "name": "Model Optimization", "desc": "Apply hyperparameter tuning and regularization to achieve peak accuracy.", "xp": 950}
    ],
    "Cybersecurity": [
        {"id": 10, "name": "Cryptographic Logic", "desc": "Implement industry-standard encryption protocols for data protection.", "xp": 650},
        {"id": 11, "name": "Threat Assessment", "desc": "Identify and mitigate critical software vulnerabilities in production code.", "xp": 850},
        {"id": 12, "name": "Defense Strategy", "desc": "Develop resilient systems to prevent social engineering and infrastructure attacks.", "xp": 450}
    ]
}

# Quiz Bank
QUIZ_BANK = {
    "Frontend": [
        {"q": "Which property is used to change the background color?", "options": ["color", "bgcolor", "background-color", "fill"], "a": 2},
        {"q": "What does DOM stand for?", "options": ["Document Object Model", "Data Object Management", "Digital Ordinance Mode", "Desktop Oriented Media"], "a": 0},
        {"q": "Which hook is used for side effects in React?", "options": ["useState", "useEffect", "useContext", "useReducer"], "a": 1},
        {"q": "Which HTML tag is used for the largest heading?", "options": ["<head>", "<h6>", "<h1>", "<heading>"], "a": 2},
        {"q": "What is the correct syntax for a JavaScript arrow function?", "options": ["() => {}", "function() {}", "call => {}", "delegate()"], "a": 0}
    ],
    "Backend": [
        {"q": "What does SQL stand for?", "options": ["Simple Query Language", "Structured Query Language", "Source Query Logic", "Systematic Quantum Link"], "a": 1},
        {"q": "Which HTTP method is typically used to create a new resource?", "options": ["GET", "POST", "PUT", "DELETE"], "a": 1},
        {"q": "Which of these is a popular NoSQL database?", "options": ["MySQL", "PostgreSQL", "MongoDB", "Oracle"], "a": 2},
        {"q": "What is the default port for a Flask application?", "options": ["3000", "8000", "5000", "8080"], "a": 2},
        {"q": "What status code represents 'Not Found'?", "options": ["200", "500", "403", "404"], "a": 3}
    ],
    "AI": [
        {"q": "What does CNN stand for in Deep Learning?", "options": ["Central Neural Network", "Convolutional Neural Network", "Computerized Node Net", "Core Neural Nexus"], "a": 1},
        {"q": "Which activation function is most common in hidden layers?", "options": ["Sigmoid", "Tanh", "ReLU", "Linear"], "a": 2},
        {"q": "What is 'Overfitting'?", "options": ["Model performs well on training data but poorly on new data", "Model is too small for the data", "Model training takes too long", "Model is not deep enough"], "a": 0},
        {"q": "Which of these is a popular AI framework?", "options": ["Django", "TensorFlow", "Laravel", "Spring"], "a": 1},
        {"q": "What is the purpose of a loss function?", "options": ["Measure model accuracy", "Measure model error", "Initialize weights", "Compress data"], "a": 1}
    ],
    "Cybersecurity": [
        {"q": "What does a VPN hide?", "options": ["Your IP address", "Your physical location", "Your browsing history from your ISP", "All of the above"], "a": 3},
        {"q": "What is CSRF?", "options": ["Cross-Site Registration Form", "Cross-Site Request Forgery", "Central Security Risk Factor", "Core System Recovery Flow"], "a": 1},
        {"q": "Which encryption is considered safer?", "options": ["MD5", "SHA-1", "AES-256", "DES"], "a": 2},
        {"q": "What is Social Engineering?", "options": ["Hacking a social network", "Manipulating people into giving up secrets", "Building a social app", "Scaling a database"], "a": 1},
        {"q": "What does the 'S' in HTTPS stand for?", "options": ["Secure", "Standard", "Socket", "Storage"], "a": 0}
    ]
}

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/profile')
def get_profile():
    return jsonify(USER_STATE)

@app.route('/api/missions/<path_name>')
def get_missions(path_name):
    # Filter out completed missions
    all_missions = SKILL_TREE.get(path_name, [])
    active_missions = [m for m in all_missions if m['id'] not in USER_STATE['completed_missions']]
    return jsonify({
        "career": path_name,
        "missions": active_missions,
        "completed_count": len(all_missions) - len(active_missions)
    })

@app.route('/api/quiz/<path_name>')
def get_quiz(path_name):
    questions = QUIZ_BANK.get(path_name, [])
    # Return questions without answers
    client_questions = [{"q": q["q"], "options": q["options"]} for q in questions]
    return jsonify({"career": path_name, "questions": client_questions})

@app.route('/api/quiz/submit', methods=['POST'])
def submit_quiz():
    data = request.json
    career = data.get('career')
    answers = data.get('answers') # List of indices
    
    questions = QUIZ_BANK.get(career, [])
    score = 0
    for i, ans in enumerate(answers):
        if i < len(questions) and ans == questions[i]['a']:
            score += 1
            
    xp_reward = score * 100 # 100 XP per correct answer
    USER_STATE['xp'] += xp_reward
    USER_STATE['level'] = 42 + (USER_STATE['xp'] - 12450) // 1000
    
    return jsonify({
        "score": score,
        "total": len(questions),
        "xp_reward": xp_reward,
        "user_state": USER_STATE
    })

@app.route("/api/career-guide", methods=["POST"])
def career_guide():
    data = request.json
    domain = data.get("domain")

    guides = {
        "Frontend": [
            "1. Master HTML5 & Semantic Web",
            "2. Advanced CSS Grid & Modern Layouts",
            "3. JavaScript (ES6+) Core Fundamentals",
            "4. React.js Component Architecture",
            "5. Performance & Asset Optimization"
        ],
        "AI": [
            "1. Python for Data Science (NumPy, Pandas)",
            "2. Mathematical Foundations of ML",
            "3. Neural Network Design with PyTorch",
            "4. Large Language Model Implementation",
            "5. AI Ethics & Deployment Strategies"
        ],
        "Cybersecurity": [
            "1. Networking Fundamentals & TCP/IP",
            "2. Linux System Administration",
            "3. Penetration Testing & Ethical Hacking",
            "4. Zero-Trust Security Architectures",
            "5. Incident Response & Threat Hunting"
        ],
        "Backend": [
            "1. Database Design & Relational Modeling",
            "2. Scalable API Architecture (REST/GraphQL)",
            "3. Distributed Systems & Microservices",
            "4. Containerization with Docker & K8s",
            "5. System Security & Cloud Infrastructure"
        ]
    }

    return jsonify({"roadmap": guides.get(domain, [])})

def generate_ai_response(message, xp, level, history=None):
    """
    Sends a chat completion request to Groq using the OpenAI-compatible SDK with multi-turn support.
    """
    messages = [
        {
            "role": "system",
            "content": f"You are the 'Mastery Node' – a highly intelligent career growth mentor aware of user XP and Level. User is currently Level {level} with {xp} XP. Your tone is professional, encouraging, and slightly futuristic. Keep responses concise and focused on career growth, skills, and the project domains (Frontend, Backend, AI, Security)."
        }
    ]

    # Add conversation history if provided
    if history and isinstance(history, list):
        messages.extend(history)

    # Add current user message
    messages.append({"role": "user", "content": message})

    try:
        completion = ai_client.chat.completions.create(
            model="llama3-8b-8192",
            messages=messages,
            temperature=0.7,
            max_tokens=256
        )
        return completion.choices[0].message.content
    except Exception as e:
        print(f"Groq API Error in generate_ai_response: {e}")
        return "My neural arrays are experiencing temporary latency. Let's focus on your current missions while I recalibrate."

@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    if not data:
        return jsonify({"error": "No data provided"}), 400
        
    message = data.get("message")
    xp = data.get("currentXP")
    level = data.get("currentLevel")
    history = data.get("history", [])

    if message is None or xp is None or level is None:
        return jsonify({"error": "Missing required fields: message, currentXP, and currentLevel"}), 400
    
    if not os.environ.get("GROQ_API_KEY") or os.environ.get("GROQ_API_KEY") == "your_groq_api_key_here":
        return jsonify({"reply": "I'm currently in offline mode. Please configure the GROQ_API_KEY to enable my full neural capacity."})

    ai_response = generate_ai_response(message, xp, level, history)
    return jsonify({"reply": ai_response})


@app.route('/api/complete_mission', methods=['POST'])
def complete_mission():
    data = request.json
    mission_id = data.get('id')
    xp_gain = data.get('xp')
    
    if mission_id not in USER_STATE['completed_missions']:
        USER_STATE['xp'] += xp_gain
        USER_STATE['completed_missions'].append(mission_id)
        
        # Simple level calculation logic (every 1000 XP)
        USER_STATE['level'] = 42 + (USER_STATE['xp'] - 12450) // 1000
        
    return jsonify({"success": True, "new_state": USER_STATE})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
