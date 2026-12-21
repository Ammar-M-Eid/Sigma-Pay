def command(String text) {
  if (isUnix()) {
    sh text
  } else {
    bat text
  }
}

def isMainBranch() {
  return !env.CHANGE_ID && (env.BRANCH_NAME == 'main' || env.GIT_BRANCH in ['main', 'origin/main', 'refs/heads/main'])
}

pipeline {
  agent any
  options {
    timestamps()
    timeout(time: 45, unit: 'MINUTES')
    disableConcurrentBuilds()
    skipDefaultCheckout(true)
  }
  parameters {
    string(name: 'REACT_APP_API_URL', defaultValue: 'http://localhost:3001', description: 'API URL embedded in the published frontend')
    string(name: 'SONAR_HOST_URL', defaultValue: 'https://sonarcloud.io', description: 'SonarQube server URL')
  }
  environment {
    CI = 'true'
    IMAGE_NAMESPACE = 'ghcr.io/ammar-m-eid'
    SIGMAPAY_API_URL = 'http://127.0.0.1:3001'
  }
  stages {
    stage('Checkout') {
      steps {
        deleteDir()
        script {
          def revision = checkout scm
          env.GIT_BRANCH = revision.GIT_BRANCH
          env.GIT_COMMIT = revision.GIT_COMMIT
        }
      }
    }
    stage('Check agent tools') {
      steps {
        script {
          command('node --version')
          command('java -version')
          command('mvn --version')
          command('docker compose version')
        }
      }
    }
    stage('Backend build, tests and coverage') {
      steps {
        dir('backend-server') { script { command('npm ci --ignore-scripts'); command('npm test') } }
      }
      post {
        always { archiveArtifacts artifacts: 'backend-server/coverage/lcov.info', allowEmptyArchive: true }
      }
    }
    stage('Frontend tests, coverage and build') {
      steps {
        dir('frontend-client') {
          script {
            command('npm ci --ignore-scripts')
            command('npm run test:ci')
            command('npm run build')
          }
        }
      }
      post {
        always { archiveArtifacts artifacts: 'frontend-client/coverage/**', allowEmptyArchive: true }
      }
    }
    stage('Container build and JUnit API contracts') {
      steps {
        script {
          command('docker compose -p sigmapay-ci up --build --wait --wait-timeout 180')
          command('mvn --batch-mode --file verification/java/pom.xml test')
          command('node verification/smoke-frontend.cjs')
        }
      }
      post {
        unsuccessful {
          script { command('docker compose -p sigmapay-ci logs --no-color') }
        }
        always {
          script { command('docker compose -p sigmapay-ci down --remove-orphans') }
          junit testResults: 'verification/java/target/surefire-reports/TEST-*.xml', allowEmptyResults: true
          archiveArtifacts artifacts: 'verification/java/target/surefire-reports/**', allowEmptyArchive: true
        }
      }
    }
    stage('SonarQube quality gate') {
      when { expression { isMainBranch() || (env.CHANGE_ID && !env.CHANGE_FORK) } }
      steps {
        withCredentials([string(credentialsId: 'sonar-token', variable: 'SONAR_TOKEN')]) {
          script {
            try {
              command('sonar-scanner -Dsonar.qualitygate.wait=true -Dsonar.qualitygate.timeout=300')
            } finally {
              if (fileExists('.scannerwork/report-task.txt')) {
                command('node verification/sonar-report.cjs')
              }
            }
          }
        }
      }
      post {
        always { archiveArtifacts artifacts: 'sonar-report.md', allowEmptyArchive: true }
      }
    }
    stage('Publish images to GHCR') {
      when { expression { isMainBranch() } }
      steps {
        script {
          env.IMAGE_TAG = "sha-${env.GIT_COMMIT}"
          withCredentials([usernamePassword(credentialsId: 'ghcr', usernameVariable: 'GHCR_USER', passwordVariable: 'GHCR_TOKEN')]) {
            try {
              if (isUnix()) {
                sh 'printf "%s" "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin'
              } else {
                bat '@echo off\necho %GHCR_TOKEN%| docker login ghcr.io -u %GHCR_USER% --password-stdin'
              }
              command("docker build --target runtime -t ${env.IMAGE_NAMESPACE}/sigmapay-backend:latest -t ${env.IMAGE_NAMESPACE}/sigmapay-backend:${env.IMAGE_TAG} backend-server")
              command("docker build --build-arg REACT_APP_API_URL -t ${env.IMAGE_NAMESPACE}/sigmapay-frontend:latest -t ${env.IMAGE_NAMESPACE}/sigmapay-frontend:${env.IMAGE_TAG} frontend-client")
              for (String image : ['sigmapay-backend', 'sigmapay-frontend']) {
                command("docker push ${env.IMAGE_NAMESPACE}/${image}:latest")
                command("docker push ${env.IMAGE_NAMESPACE}/${image}:${env.IMAGE_TAG}")
              }
            } finally {
              command('docker logout ghcr.io')
            }
          }
        }
      }
    }
  }
}
