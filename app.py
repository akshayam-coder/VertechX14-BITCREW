from flask import Flask, render_template

app = Flask(__name__)

@app.route("/")
def dashboard():
    return render_template("index.html")


@app.route("/questions")
def questions():
    return "<h1>Question Bank page is under development</h1>"


@app.route("/paper-generation")
def paper_generation():
    return "<h1>Paper Generation page is under development</h1>"


@app.route("/centres")
def centres():
    return "<h1>Examination Centres page is under development</h1>"


@app.route("/secure-release")
def secure_release():
    return "<h1>Secure Release page is under development</h1>"


@app.route("/leak-detection")
def leak_detection():
    return "<h1>Leak Detection page is under development</h1>"


@app.route("/reports")
def reports():
    return "<h1>Reports page is under development</h1>"


if __name__ == "__main__":
    app.run(debug=True)