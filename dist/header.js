// The header: shows the user, or the button to log in. pack.min.js of the site has the menus and the
// notifications
var stCurrentUser = "curusr",
	isUser = false;

function _showHeaderIcon() {
	$('#header-icons').removeClass('hide');
}

function _updateLoginUser(response) {
	var readS3 = getLocalStorage("inCgf") != null ? aws2quire: identity,
	    user = $('.t-user'),
		userId = response['id'],
		userName = response['name'],
		initials = response['initials'],
		userImg = readS3(response['image']),
		iconColor = response['iconColor'];

	isUser = true;

	// update for icon and its dropdown
	user.find('.dropdown-header').text(userName);
	user.find('.user-icon-wrapper').append(
		userImg ?
			$('<img class="img-icon x30 circle" src="' + userImg + '" alt="' + userName + '">') :
			$('<div class="img-icon x30 circle bg iconc-' + iconColor +'">' + initials + '</div>')
	);
	user.find('.icon-user-o').parent().attr('href', '/u/' + userId);

    $('#header-wrapper').addClass('qr-collapse-navbar-768');
	// remove stuff for non-user
	$('li.login').remove();

	$('.workspace').removeClass('hide');

	user.removeClass('hide');

  var notification = window['notification'];
  if (notification) {
    $('.t-notification').removeClass('hide');
    notification.init();
  } 
	_showHeaderIcon();
}

function _updateNonLoginUser() {
	// remove stuff for user
	$('#header-wrapper').addClass('qr-collapse-navbar-768');
    $('li.workspace, li.t-notification, li.t-user').remove();

    $('.login').removeClass('hide');

	_showHeaderIcon();
}

window.sendQS = function (data, callback, failCallback) {
	var channel = $('body').data('qs') || 'qs';
		//#7994: for chrome extension, we have to use /qs
//	var segs = location.pathname.match(/^\/([^/]+)\//);

	return $.ajax({
		type: 'POST',
		url: '/' + channel,
			//for chrome extension, we need to specify absolute path
		data: JSON.stringify(data),
		contentType: "application/json;charset=UTF-8",
//		headers: {"x-spg": segs ? segs[1]: ''}
	})
	.done(callback)
	.fail(function (xhr) {
		if (failCallback)
			failCallback(xhr);
		else {
			var msg = netErrorMsg(xhr);
			if (msg)
				showAlert($('#body'), msg, 'alert-danger');
		}

	});
};

///URL of our files in Amazon S3
var s3AwsUrl = "https://quire.s3.amazonaws.com";
/// The prefix that was mapped to [s3AwsUrl]
var quireS3Prefix = "/quis3";

/// Whether the given path is [s3AwsUrl].
function isAwsS3Path(path) {
    return path && (path.startsWith(s3AwsUrl+'/') || path == s3AwsUrl);
}

function aws2quire(path) {
    return isAwsS3Path(path) ? quireS3Prefix+path.substring(s3AwsUrl.length): path;
}

function identity(v) {
    return v;
}

function getLocalStorage(key, decode) { //default: true
	try {
		var val = localStorage[key];
		return val != null && decode != false ? JSON.parse(val): val;
	} catch ( e ) {
	}
}

$(function() {
	sendQS([stCurrentUser, null], function(response) {
		if (response)
			_updateLoginUser(response);
		else
			_updateNonLoginUser();
	}, function() {
		_updateNonLoginUser();
		_showHeaderIcon();
	});
});
