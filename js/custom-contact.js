(function($) {
	// No form backend is connected yet. Never submit, and never claim that a message was sent.
	// When a backend is ready, replace the submitHandler below.
	$("#contact_form, #contact-form").first().validate({
		submitHandler: function(form) {
			$("#form-result").remove();
			$('<div id="form-result" class="alert alert-warning" role="alert"></div>')
				.html('<strong>Your message was not sent.</strong> Online sending is not available yet. Please call <a href="tel:+919310640513">+91 9310640513</a> or email <a href="mailto:info@webincoder.com">info@webincoder.com</a>.')
				.insertBefore($(form).find('button[type="submit"]').first());
			return false;
		}
	});
})(jQuery);
