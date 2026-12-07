const submitModal = new bootstrap.Modal(document.getElementById("submit-modal"));

document.getElementById("scribe-start").addEventListener("click", function() {
    submitModal.show();
})