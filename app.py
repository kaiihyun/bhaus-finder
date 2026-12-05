from flask import Flask, request, jsonify, render_template
app = Flask(__name__) #ask application creation

import csv
import json

#FUNCTIONS =============================================================
def addbh(name, location, gender, rent, perks, rating):
    with open("data.csv", "a", newline="") as file:
        writer = csv.writer(file)
        writer.writerow([name, location, gender, rent, perks, rating])



#API ROUTES =============================================================

#home page
@app.route("/")
def home():
    return render_template("index.html")


#calculate route
@app.route("/update_data", methods=["GET"])
def update_data():
    success = False

    #get the data from js parameters
    name = str(request.args.get("name"))
    location = str(request.args.get("location"))
    gender = str(request.args.get("gender"))
    rent = float(request.args.get("rent"))
    operation = str(request.args.get("operation"))
    perks = json.loads(request.args.get("perks", "[]"))
    rating = (request.args.get("rating"))
    desc = str(request.args.get("desc"))


    if operation == "ADD":
        addbh(name, location, gender, rent, perks, rating)
        success = True


    return jsonify({
        "success": success,
        "operation": operation,
        "added": {
            "name": name,
            "rent": rent,
            "location": location,
            "gender": gender,
            "perks": perks,
            "rating": rating,
            "desc": desc
        }
    })


# end =================================================================

if __name__ == "__main__":
    app.run(debug=True, port=8000)