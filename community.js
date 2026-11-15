document.addEventListener('DOMContentLoaded', function() {

    let slideIndex = 0;
    const slides = document.querySelectorAll('.story-slide');
    const slideshowInterval = 5000; 

    function showSlides() {
    
        slides.forEach(slide => {
            slide.classList.remove('active');
        });


        slideIndex++;
        if (slideIndex > slides.length) {
            slideIndex = 1;
        }

      
        if (slides.length > 0) {
            slides[slideIndex - 1].classList.add('active');
        }

        setTimeout(showSlides, slideshowInterval);
    }

    if (slides.length > 0) {
        showSlides();
    }

    const storyForm = document.querySelector('.story-form');
    const submitBtn = document.querySelector('.submit-btn');

    if (storyForm) {
        storyForm.addEventListener('submit', function(event) {
          
            event.preventDefault(); 

            const submissionSuccessful = true; 

            if (submissionSuccessful) {
               
                alert('Success! Your story has been submitted and is awaiting approval. Thank you for sharing!');
                
                storyForm.reset();
                
                
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitted!';
                setTimeout(() => {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit Story';
                }, 3000); 

            } else {
                alert('Submission failed. Please check your network connection and try again.');
            }
        });
    }

});