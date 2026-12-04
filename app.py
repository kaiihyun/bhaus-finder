from flask import Flask, request, jsonify, render_template
app = Flask(__name__) #ask application creation

import csv

#FUNCTIONS =============================================================
def addbh(name, location, gender, rent):
    with open("data.csv", "a", newline="") as file:
        writer = csv.writer(file)
        writer.writerow([name, location, gender, rent])



#API ROUTES =============================================================

#home page
@app.route("/")
def home():
    return render_template("index.html")


#calculate route
@app.route("/update_data", methods=["GET"])
def update_data():
    success = False
    name = str(request.args.get("name"))
    location = str(request.args.get("location"))
    gender = str(request.args.get("gender"))
    rent = float(request.args.get("rent"))
    operation = str(request.args.get("operation"))


    if operation == "ADD":
        addbh(name, location, gender, rent)
        success = True


    return jsonify({
        "success": success,
        "operation": operation,
        "added": {
            "name": name,
            "rent": rent,
            "location": location,
            "gender": gender
        }
    })


# end =================================================================

if __name__ == "__main__":
    app.run(debug=True, port=8000)