document.addEventListener("DOMContentLoaded", () => {
  localStorage.removeItem("authToken");    
  localStorage.removeItem("userData");     
  sessionStorage.clear();                  
  alert("User successfully logged out.");
});