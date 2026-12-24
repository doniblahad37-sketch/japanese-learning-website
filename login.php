<?php
session_start();

require_once "connect.php";

mysqli_set_charset($conn, "utf8mb4");

$login = "";
$error = "";

function cleanOutput($value) {
    return htmlspecialchars($value, ENT_QUOTES, "UTF-8");
}

if (isset($_SESSION["user_id"])) {
    header("Location: index.html");
    exit();
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {
    $login = trim($_POST["login"] ?? "");
    $password = $_POST["password"] ?? "";

    if ($login === "" || $password === "") {
        $error = "Please enter your username or email and password.";
    } else {
        $sql = "
            SELECT id, username, email, password
            FROM users
            WHERE username = ? OR email = ?
            LIMIT 1
        ";

        $stmt = mysqli_prepare($conn, $sql);

        if (!$stmt) {
            $error = "Something went wrong. Please try again.";
        } else {
            $emailLogin = strtolower($login);

            mysqli_stmt_bind_param(
                $stmt,
                "ss",
                $login,
                $emailLogin
            );

            mysqli_stmt_execute($stmt);

            $result = mysqli_stmt_get_result($stmt);

            $user = mysqli_fetch_assoc($result);

            if ($user && password_verify($password, $user["password"])) {
                session_regenerate_id(true);

                $_SESSION["user_id"] = (int) $user["id"];
                $_SESSION["username"] = $user["username"];
                $_SESSION["email"] = $user["email"];

                header("Location: index.html");
                exit();
            } else {
                $error = "Incorrect username/email or password.";
            }

            mysqli_stmt_close($stmt);
        }
    }
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <title>Login | LANGJAP</title>

  <link rel="stylesheet" href="common.css">

  <style>
    .auth-page {
      min-height: calc(100vh - 72px);
      padding: 65px 0 20px;
    }

    .auth-wrapper {
      width: min(460px, calc(100% - 32px));
      margin: 0 auto;
    }

    .auth-heading {
      margin-bottom: 24px;
      text-align: center;
    }

    .auth-heading h1 {
      margin: 5px 0 8px;
      font-size: clamp(2rem, 5vw, 2.8rem);
      line-height: 1.15;
    }

    .auth-heading p:last-child {
      margin: 0;
      color: var(--muted);
      font-size: 0.92rem;
    }

    .page-eyebrow {
      margin: 0;
      color: var(--primary);
      font-size: 0.74rem;
      font-weight: 800;
      letter-spacing: 0.14em;
    }

    .auth-card {
      padding: 28px;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      background: var(--surface);
      box-shadow: var(--shadow-sm);
    }

    .form-group {
      margin-bottom: 17px;
    }

    .form-group label {
      margin-bottom: 6px;
      display: block;
      color: var(--text);
      font-size: 0.84rem;
      font-weight: 800;
    }

    .form-group input {
      min-height: 48px;
      padding: 11px 13px;
    }

    .auth-message {
      margin-bottom: 18px;
      padding: 11px 13px;
      border: 1px solid rgba(185, 74, 72, 0.25);
      border-radius: 10px;
      background: rgba(185, 74, 72, 0.08);
      color: var(--accent);
      font-size: 0.84rem;
      font-weight: 700;
    }

    .login-button {
      width: 100%;
      margin-top: 5px;
    }

    .auth-bottom {
      margin: 20px 0 0;
      text-align: center;
      color: var(--muted);
      font-size: 0.84rem;
    }

    .auth-bottom a {
      color: var(--primary);
      font-weight: 800;
    }

    .auth-bottom a:hover {
      text-decoration: underline;
    }

    @media (max-width: 520px) {
      .auth-page {
        padding-top: 40px;
      }

      .auth-card {
        padding: 22px 18px;
      }
    }
  </style>
</head>

<body>

<header class="site-header">

  <nav class="navbar" aria-label="Main navigation">

    <a class="logo" href="index.html">
      LANGJAP
    </a>

    <button
      class="nav-toggle"
      type="button"
      aria-label="Open navigation menu"
      aria-expanded="false"
    >
      <span class="nav-toggle-lines">
        <span></span>
        <span></span>
        <span></span>
      </span>
    </button>

    <ul class="nav-links">
      <li>
        <a href="index.html">Home</a>
      </li>

      <li>
        <a href="kanji.html">Learn Kanji</a>
      </li>

      <li>
        <a href="quiz.html">Quiz</a>
      </li>

      <li>
        <a href="reallife.html">Real Life</a>
      </li>

      <li>
        <a href="progress.html">Progress</a>
      </li>
    </ul>

    <a class="login-btn" href="login.php">
      Login
    </a>

  </nav>

</header>


<main class="auth-page">

  <div class="auth-wrapper">

    <div class="auth-heading">

      <p class="page-eyebrow">
        WELCOME BACK
      </p>

      <h1>
        Login
      </h1>

      <p>
        Login to continue your Japanese learning journey.
      </p>

    </div>


    <section class="auth-card">

      <?php if ($error !== ""): ?>

        <div class="auth-message">
          <?php echo cleanOutput($error); ?>
        </div>

      <?php endif; ?>


      <form method="post" action="login.php">

        <div class="form-group">

          <label for="login">
            Username or Email
          </label>

          <input
            type="text"
            id="login"
            name="login"
            value="<?php echo cleanOutput($login); ?>"
            placeholder="Enter username or email"
            autocomplete="username"
            required
          >

        </div>


        <div class="form-group">

          <label for="password">
            Password
          </label>

          <input
            type="password"
            id="password"
            name="password"
            placeholder="Enter your password"
            autocomplete="current-password"
            required
          >

        </div>


        <button
          type="submit"
          class="btn btn-primary login-button"
        >
          Login
        </button>

      </form>


      <p class="auth-bottom">
        Don't have an account?
        <a href="register.php">
          Create Account
        </a>
      </p>

    </section>

  </div>

</main>


<footer class="site-footer">

  <div class="footer-inner">

    <div>
      <strong>LANGJAP</strong>
      <br>
      Learn practical Japanese step by step.
    </div>

    <div class="footer-links">
      <a href="kanji.html">Kanji</a>
      <a href="quiz.html">Quiz</a>
      <a href="reallife.html">Real Life</a>
      <a href="progress.html">Progress</a>
    </div>

  </div>

</footer>


<script src="common.js"></script>

</body>

</html>