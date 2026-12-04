
//CALCULATE FUNCTION
async function add_bh(operation) {

    // define variables
    let name = document.getElementById("name").value;
    let rent = document.getElementById("rent").value;
    let location = document.getElementById("location").value;
    let genderrr = document.querySelector('input[name="gender"]:checked');
    let gender = genderrr ? genderrr.value : "";
    
  
    
    //call python
    const response = await fetch(
        `/update_data?name=${name}&rent=${rent}&location=${location}&gender=${gender}&operation=${operation}`
    )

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
            res.added.gender;
        
    }
       

}