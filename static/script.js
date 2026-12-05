
//CALCULATE FUNCTION
async function add_bh(operation) {

    // define variables
    let name = document.getElementById("name").value;
    let rent = document.getElementById("rent").value;
    let location = document.getElementById("location").value;
    let genderrr = document.querySelector('input[name="gender"]:checked');
    let gender = genderrr ? genderrr.value : "";
    let rating = document.getElementById("rating").value;
    let desc = document.getElementById("desc").value;

    let perks = Array.from(
        document.querySelectorAll('input[name="perks"]:checked')
    ).map(item=>item.id)
    

    const parameters = new URLSearchParams({
        operation,
        name,
        location,
        rent,
        gender,
        perks: JSON.stringify(perks),
        rating,
        desc
       
    })
  
    
    //call python
    const response = await fetch(`/update_data?${parameters}`)

    //get result
    const res = await response.json();

    //print output in html
    if (res.success){
        let output = document.getElementById("output")
        output.textContent = ""
        if (res.operation == "ADD"){
             output.textContent += "Successfully added "
        }

        output.textContent +=
            res.added.name + " " +
            res.added.rent + " " +
            res.added.location + " " +
            res.added.gender + " " +
            res.added.perks + " " +
            res.added.rating + " " +
            res.added.desc;
        
    }
       

}