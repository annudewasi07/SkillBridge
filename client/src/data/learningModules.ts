export type LearningResourceType = 'Video' | 'Docs' | 'Course' | 'Article' | 'Playlist';

export interface LearningModuleSeed {
  skill: string;
  aliases: string[];
  track: string;
  roles: string[];
  sources: Array<{
    title: string;
    platform: string;
    type: LearningResourceType;
    url: string;
    duration: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    outcome: string;
  }>;
}

const MODULES: LearningModuleSeed[] = [
  {
    skill: 'Data Structures & Algorithms', aliases: ['DSA', 'Algorithms', 'Data Structures', 'Problem Solving', 'Coding Interviews'], track: 'Programming & DSA', roles: ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'QA / Automation Engineer'], sources: [
      { title: 'Core Data Structures and Complexity', platform: 'VisuAlgo + OpenDSA', type: 'Course', url: 'https://opendsa-server.cs.vt.edu/', duration: '8–12 hours', difficulty: 'Beginner', outcome: 'Learn arrays, lists, stacks, queues, trees, graphs, and Big O using visual explanations.' },
      { title: 'Interview Patterns Practice Lab', platform: 'NeetCode', type: 'Course', url: 'https://neetcode.io/practice', duration: '12–20 hours', difficulty: 'Intermediate', outcome: 'Practice search, two pointers, sliding windows, recursion, dynamic programming, and graph problems.' }
    ]
  },
  {
    skill: 'Object-Oriented Programming', aliases: ['OOP', 'Object Oriented Design', 'Classes', 'Design Patterns'], track: 'Programming & DSA', roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer'], sources: [
      { title: 'OOP Principles and Class Design', platform: 'Refactoring.Guru', type: 'Docs', url: 'https://refactoring.guru/design-patterns', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Apply encapsulation, composition, inheritance, polymorphism, and practical class design.' },
      { title: 'Design Patterns by Example', platform: 'Refactoring.Guru', type: 'Course', url: 'https://refactoring.guru/design-patterns/catalog', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Recognize and implement common creational, structural, and behavioral patterns.' }
    ]
  },
  {
    skill: 'Git & GitHub', aliases: ['Git', 'GitHub', 'Version Control', 'Git Workflows'], track: 'Programming & DSA', roles: ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'DevOps / Cloud Engineer', 'QA / Automation Engineer'], sources: [
      { title: 'Git Fundamentals and Collaboration', platform: 'Pro Git', type: 'Docs', url: 'https://git-scm.com/book/en/v2', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Practice commits, branches, merges, conflict resolution, remotes, and code review workflows.' },
      { title: 'GitHub Skills: Pull Requests and Actions', platform: 'GitHub Skills', type: 'Course', url: 'https://skills.github.com/', duration: '2–4 hours', difficulty: 'Intermediate', outcome: 'Complete guided repository exercises for pull requests, project workflows, and automation.' }
    ]
  },
  {
    skill: 'JavaScript', aliases: ['JS', 'JavaScript / Python', 'ES6', 'Async JavaScript', 'DOM'], track: 'Frontend Development', roles: ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'QA / Automation Engineer'], sources: [
      { title: 'JavaScript Language Foundations', platform: 'javascript.info', type: 'Course', url: 'https://javascript.info/', duration: '12–20 hours', difficulty: 'Beginner', outcome: 'Learn values, functions, objects, arrays, modules, promises, async/await, and browser APIs.' },
      { title: 'Modern JavaScript Practice', platform: 'MDN Web Docs', type: 'Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Build interactive pages with events, DOM updates, validation, and asynchronous requests.' }
    ]
  },
  {
    skill: 'HTML5 & CSS3', aliases: ['HTML', 'CSS', 'Web Basics', 'Responsive Design', 'Accessibility'], track: 'Frontend Development', roles: ['Frontend Developer', 'Full Stack Developer', 'UI/UX & Product Development'], sources: [
      { title: 'Semantic HTML and Accessible Forms', platform: 'MDN Web Docs', type: 'Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Structure pages with semantic elements, accessible forms, and useful document landmarks.' },
      { title: 'Responsive CSS Layout Workshop', platform: 'web.dev', type: 'Course', url: 'https://web.dev/learn/css', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Use the cascade, flexbox, grid, responsive layouts, and modern CSS features.' }
    ]
  },
  {
    skill: 'React', aliases: ['React 18', 'React.js', 'React Hooks', 'Frontend Frameworks'], track: 'Frontend Development', roles: ['Frontend Developer', 'Full Stack Developer', 'Software Engineer'], sources: [
      { title: 'React Components, State, and Hooks', platform: 'React Official Learn', type: 'Docs', url: 'https://react.dev/learn', duration: '6–10 hours', difficulty: 'Beginner', outcome: 'Build components and use props, state, events, effects, and custom hooks.' },
      { title: 'Build a React Project Step by Step', platform: 'Scrimba', type: 'Course', url: 'https://scrimba.com/learn/learnreact', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Practice component composition, forms, state updates, and shipping a small app.' }
    ]
  },
  {
    skill: 'TypeScript', aliases: ['TypeScript 5', 'Types', 'Generics', 'Type Guards'], track: 'Frontend Development', roles: ['Frontend Developer', 'Backend Developer', 'Full Stack Developer'], sources: [
      { title: 'TypeScript Handbook', platform: 'TypeScript Official Docs', type: 'Docs', url: 'https://www.typescriptlang.org/docs/handbook/intro.html', duration: '6–8 hours', difficulty: 'Beginner', outcome: 'Use annotations, narrowing, unions, interfaces, generics, and modules safely.' },
      { title: 'TypeScript Exercises and Type Challenges', platform: 'Type Challenges', type: 'Course', url: 'https://github.com/type-challenges/type-challenges', duration: '6–12 hours', difficulty: 'Advanced', outcome: 'Strengthen type modeling through progressively harder practical challenges.' }
    ]
  },
  {
    skill: 'State Management', aliases: ['Redux', 'Zustand', 'React State Management'], track: 'Frontend Development', roles: ['Frontend Developer', 'Full Stack Developer'], sources: [
      { title: 'Redux Toolkit Essentials', platform: 'Redux Official Docs', type: 'Docs', url: 'https://redux.js.org/tutorials/essentials/part-1-overview-concepts', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Model shared state, async requests, reducers, and predictable updates.' },
      { title: 'Zustand State Management Guide', platform: 'Zustand', type: 'Docs', url: 'https://zustand.docs.pmnd.rs/getting-started/introduction', duration: '2–3 hours', difficulty: 'Intermediate', outcome: 'Build small stores and choose a state approach that fits an application.' }
    ]
  },
  {
    skill: 'Tailwind CSS', aliases: ['Tailwind', 'Utility CSS', 'Design Systems'], track: 'Frontend Development', roles: ['Frontend Developer', 'Full Stack Developer', 'UI/UX & Product Development'], sources: [
      { title: 'Tailwind CSS Fundamentals', platform: 'Tailwind CSS Docs', type: 'Docs', url: 'https://tailwindcss.com/docs/styling-with-utility-classes', duration: '2–4 hours', difficulty: 'Beginner', outcome: 'Compose responsive layouts, variants, states, and reusable visual patterns.' },
      { title: 'Build a Responsive Interface', platform: 'Tailwind CSS Docs', type: 'Course', url: 'https://tailwindcss.com/docs/responsive-design', duration: '3–5 hours', difficulty: 'Intermediate', outcome: 'Apply breakpoints, dark mode, accessibility states, and consistent spacing.' }
    ]
  },
  {
    skill: 'Node.js & Express', aliases: ['Node.js', 'Express', 'Backend Development', 'Node Express'], track: 'Backend Development', roles: ['Backend Developer', 'Full Stack Developer', 'Software Engineer'], sources: [
      { title: 'Node.js Runtime and Server Fundamentals', platform: 'Node.js Learn', type: 'Docs', url: 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Understand the event loop, modules, file access, HTTP, and asynchronous patterns.' },
      { title: 'Express APIs and Middleware', platform: 'Express Official Guide', type: 'Docs', url: 'https://expressjs.com/en/guide/routing.html', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Build routes, middleware, validation, error handling, and REST endpoints.' }
    ]
  },
  {
    skill: 'PostgreSQL & SQL', aliases: ['SQL', 'SQL & DBMS', 'Database Engineering', 'PostgreSQL', 'DBMS', 'Prisma'], track: 'Database Engineering', roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'AI / Machine Learning Engineer'], sources: [
      { title: 'SQL Queries, Joins, and Aggregation', platform: 'SQLBolt', type: 'Course', url: 'https://sqlbolt.com/', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Practice SELECT, filtering, joins, grouping, and subqueries on interactive lessons.' },
      { title: 'PostgreSQL Modeling and Performance', platform: 'PostgreSQL Tutorial', type: 'Docs', url: 'https://www.postgresql.org/docs/current/tutorial.html', duration: '8–12 hours', difficulty: 'Advanced', outcome: 'Learn schema design, constraints, transactions, indexes, and query planning.' }
    ]
  },
  {
    skill: 'RESTful APIs', aliases: ['REST API', 'REST APIs', 'HTTP APIs', 'API Design'], track: 'Backend Development', roles: ['Backend Developer', 'Full Stack Developer', 'AI / Machine Learning Engineer', 'QA / Automation Engineer'], sources: [
      { title: 'HTTP and REST API Fundamentals', platform: 'MDN Web Docs', type: 'Docs', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Understand methods, status codes, headers, caching, and resource-oriented APIs.' },
      { title: 'API Design and Testing Workshop', platform: 'Postman Learning Center', type: 'Course', url: 'https://learning.postman.com/docs/getting-started/introduction/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Design, document, test, and automate API workflows with collections.' }
    ]
  },
  {
    skill: 'System Design & Caching', aliases: ['System Design', 'System Design & Caching', 'Caching', 'Scalability', 'Microservices', 'Distributed Systems'], track: 'System Design', roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer'], sources: [
      { title: 'System Design Fundamentals', platform: 'System Design Primer', type: 'Article', url: 'https://github.com/donnemartin/system-design-primer', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Explore APIs, databases, caches, queues, load balancing, and scaling tradeoffs.' },
      { title: 'Design Distributed Systems by Example', platform: 'ByteByteGo', type: 'Video', url: 'https://bytebytego.com/', duration: '6–10 hours', difficulty: 'Advanced', outcome: 'Practice architecture diagrams and reason about reliability, latency, and scale.' }
    ]
  },
  {
    skill: 'Docker & Microservices', aliases: ['Docker', 'Docker Containers', 'Containers', 'Microservices'], track: 'DevOps & Cloud', roles: ['Backend Developer', 'AI / Machine Learning Engineer', 'DevOps / Cloud Engineer'], sources: [
      { title: 'Docker Containers from First Principles', platform: 'Docker Docs', type: 'Docs', url: 'https://docs.docker.com/get-started/', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Create images, run containers, persist data, and connect services.' },
      { title: 'Containerized Services and Compose', platform: 'Docker Docs', type: 'Course', url: 'https://docs.docker.com/compose/gettingstarted/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Build and run a multi-service app with networks, volumes, and environment settings.' }
    ]
  },
  {
    skill: 'Python', aliases: ['Python Scripting', 'JavaScript / Python', 'Python Programming'], track: 'AI / Machine Learning', roles: ['Data Analyst', 'Data Scientist', 'AI / Machine Learning Engineer', 'QA / Automation Engineer', 'Cybersecurity Engineer'], sources: [
      { title: 'Python Language Foundations', platform: 'Python Official Tutorial', type: 'Docs', url: 'https://docs.python.org/3/tutorial/', duration: '8–12 hours', difficulty: 'Beginner', outcome: 'Learn data types, control flow, functions, modules, exceptions, and files.' },
      { title: 'Python Practice and Small Projects', platform: 'Exercism', type: 'Course', url: 'https://exercism.org/tracks/python', duration: '8–14 hours', difficulty: 'Intermediate', outcome: 'Solve progressively harder exercises with readable, tested Python.' }
    ]
  },
  {
    skill: 'Pandas & NumPy', aliases: ['Pandas', 'NumPy', 'Data Wrangling', 'Data Analysis'], track: 'Data Science & Analytics', roles: ['Data Analyst', 'Data Scientist', 'Data Engineering'], sources: [
      { title: 'NumPy and Array Computing', platform: 'NumPy Learn', type: 'Docs', url: 'https://numpy.org/learn/', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Use arrays, vectorized operations, indexing, broadcasting, and numerical routines.' },
      { title: 'Pandas Data Cleaning and Analysis', platform: 'Pandas Getting Started', type: 'Docs', url: 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Load, clean, transform, join, group, and summarize real datasets.' }
    ]
  },
  {
    skill: 'Data Visualization', aliases: ['Visualization', 'Data Viz', 'Charts', 'Dashboarding'], track: 'Data Science & Analytics', roles: ['Data Analyst', 'Data Scientist'], sources: [
      { title: 'Communicate Data with Charts', platform: 'Observable Plot', type: 'Docs', url: 'https://observablehq.com/plot/what-is-plot', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Select clear visual encodings and build readable charts from structured data.' },
      { title: 'Python Visualization Practice', platform: 'Seaborn', type: 'Docs', url: 'https://seaborn.pydata.org/tutorial.html', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Explore distributions, relationships, categorical data, and statistical graphics.' }
    ]
  },
  {
    skill: 'Tableau & Power BI', aliases: ['Tableau', 'PowerBI', 'Power BI', 'Business Intelligence'], track: 'Data Science & Analytics', roles: ['Data Analyst', 'Data Scientist'], sources: [
      { title: 'Tableau Public Guided Learning', platform: 'Tableau', type: 'Course', url: 'https://www.tableau.com/learn/training', duration: '6–10 hours', difficulty: 'Beginner', outcome: 'Connect data, create calculated fields, design dashboards, and share insights.' },
      { title: 'Power BI Learning Paths', platform: 'Microsoft Learn', type: 'Course', url: 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi/', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Transform data, build a model, create reports, and publish interactive dashboards.' }
    ]
  },
  {
    skill: 'Statistics & Probability', aliases: ['Statistics', 'Probability', 'Statistics & Probability', 'Hypothesis Testing'], track: 'Data Science & Analytics', roles: ['Data Analyst', 'Data Scientist'], sources: [
      { title: 'Statistics and Probability Foundations', platform: 'Khan Academy', type: 'Course', url: 'https://www.khanacademy.org/math/statistics-probability', duration: '10–16 hours', difficulty: 'Beginner', outcome: 'Learn distributions, sampling, confidence intervals, probability, and inference.' },
      { title: 'Statistical Thinking for Data Science', platform: 'Seeing Theory', type: 'Docs', url: 'https://seeing-theory.brown.edu/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Build intuition for probability and statistical ideas through interactive visuals.' }
    ]
  },
  {
    skill: 'Scikit-Learn & Machine Learning', aliases: ['Scikit-Learn', 'Machine Learning', 'ML', 'Predictive Modeling'], track: 'AI / Machine Learning', roles: ['Data Scientist', 'AI / Machine Learning Engineer'], sources: [
      { title: 'Practical Machine Learning with Scikit-Learn', platform: 'Scikit-learn User Guide', type: 'Docs', url: 'https://scikit-learn.org/stable/tutorial/index.html', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Prepare data, train models, evaluate metrics, tune parameters, and avoid leakage.' },
      { title: 'Intro to Machine Learning Projects', platform: 'Kaggle Learn', type: 'Course', url: 'https://www.kaggle.com/learn/intro-to-machine-learning', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Train and validate supervised models in short, hands-on notebook lessons.' }
    ]
  },
  {
    skill: 'Deep Learning', aliases: ['Neural Networks', 'Deep Neural Networks'], track: 'AI / Machine Learning', roles: ['Data Scientist', 'AI / Machine Learning Engineer'], sources: [
      { title: 'Deep Learning with PyTorch', platform: 'PyTorch Tutorials', type: 'Docs', url: 'https://pytorch.org/tutorials/beginner/basics/intro.html', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Build tensors, datasets, training loops, neural networks, and model evaluation.' },
      { title: 'Practical Deep Learning Course', platform: 'fast.ai', type: 'Course', url: 'https://course.fast.ai/', duration: '20–30 hours', difficulty: 'Advanced', outcome: 'Train and deploy practical models using a top-down, project-based sequence.' }
    ]
  },
  {
    skill: 'PyTorch & TensorFlow', aliases: ['PyTorch', 'TensorFlow', 'TensorFlow and PyTorch'], track: 'AI / Machine Learning', roles: ['AI / Machine Learning Engineer', 'Data Scientist'], sources: [
      { title: 'PyTorch Beginner to Model Training', platform: 'PyTorch Tutorials', type: 'Docs', url: 'https://pytorch.org/tutorials/beginner/basics/intro.html', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Create tensors, datasets, neural networks, loss functions, and optimizers.' },
      { title: 'TensorFlow Tutorials and Keras', platform: 'TensorFlow', type: 'Docs', url: 'https://www.tensorflow.org/tutorials', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Build, train, evaluate, and export models using TensorFlow and Keras.' }
    ]
  },
  {
    skill: 'FastAPI', aliases: ['Python APIs', 'FastAPI Backend'], track: 'Backend Development', roles: ['AI / Machine Learning Engineer', 'Backend Developer'], sources: [
      { title: 'FastAPI Core Tutorial', platform: 'FastAPI Official Docs', type: 'Docs', url: 'https://fastapi.tiangolo.com/tutorial/', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Create typed endpoints, validation, dependencies, errors, and async services.' },
      { title: 'Deploy a Python API', platform: 'Render Docs', type: 'Article', url: 'https://render.com/docs/deploy-fastapi', duration: '2–4 hours', difficulty: 'Advanced', outcome: 'Package and deploy a FastAPI service with production configuration.' }
    ]
  },
  {
    skill: 'Transformers & LLMs', aliases: ['Transformers', 'LLMs', 'Large Language Models', 'Generative AI'], track: 'Generative AI & LLMs', roles: ['AI / Machine Learning Engineer', 'Data Scientist'], sources: [
      { title: 'Transformer Models and NLP', platform: 'Hugging Face Course', type: 'Course', url: 'https://huggingface.co/learn/nlp-course/', duration: '10–16 hours', difficulty: 'Intermediate', outcome: 'Understand tokenizers, transformer architectures, fine-tuning, and model hubs.' },
      { title: 'Build LLM Applications with Open Models', platform: 'Hugging Face Learn', type: 'Docs', url: 'https://huggingface.co/learn', duration: '8–12 hours', difficulty: 'Advanced', outcome: 'Compare models and assemble generation, evaluation, and deployment workflows.' }
    ]
  },
  {
    skill: 'RAG Architecture', aliases: ['RAG', 'Retrieval Augmented Generation', 'LangChain', 'LlamaIndex'], track: 'Generative AI & LLMs', roles: ['AI / Machine Learning Engineer'], sources: [
      { title: 'Retrieval-Augmented Generation Concepts', platform: 'LlamaIndex', type: 'Docs', url: 'https://docs.llamaindex.ai/en/stable/understanding/rag/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Build ingestion, chunking, retrieval, grounding, and evaluation steps for RAG.' },
      { title: 'RAG Application Practice', platform: 'LangChain', type: 'Docs', url: 'https://python.langchain.com/docs/tutorials/rag/', duration: '4–8 hours', difficulty: 'Advanced', outcome: 'Create and test a document question-answering application with citations.' }
    ]
  },
  {
    skill: 'Vector Databases', aliases: ['Vector Database', 'Embeddings', 'Similarity Search', 'pgvector'], track: 'Generative AI & LLMs', roles: ['AI / Machine Learning Engineer', 'Data Engineering'], sources: [
      { title: 'Vector Search with pgvector', platform: 'pgvector', type: 'Docs', url: 'https://github.com/pgvector/pgvector', duration: '3–5 hours', difficulty: 'Intermediate', outcome: 'Store embeddings and run exact or approximate similarity search in PostgreSQL.' },
      { title: 'Vector Database Concepts and Retrieval', platform: 'Pinecone Learn', type: 'Article', url: 'https://www.pinecone.io/learn/vector-database/', duration: '3–5 hours', difficulty: 'Advanced', outcome: 'Understand vector indexing, metadata filtering, retrieval quality, and tradeoffs.' }
    ]
  },
  {
    skill: 'Linux Systems', aliases: ['Linux', 'Linux Hardening', 'Shell', 'Bash'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer', 'Cybersecurity Engineer', 'Backend Developer'], sources: [
      { title: 'Linux Command Line and Filesystems', platform: 'Linux Journey', type: 'Course', url: 'https://linuxjourney.com/', duration: '5–8 hours', difficulty: 'Beginner', outcome: 'Practice shell navigation, permissions, processes, packages, networking, and services.' },
      { title: 'Linux Administration Practice', platform: 'OverTheWire Bandit', type: 'Course', url: 'https://overthewire.org/wargames/bandit/', duration: '5–10 hours', difficulty: 'Intermediate', outcome: 'Solve command-line challenges involving files, SSH, text tools, and permissions.' }
    ]
  },
  {
    skill: 'Kubernetes Orchestration', aliases: ['Kubernetes', 'K8s', 'Orchestration'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer', 'AI / Machine Learning Engineer'], sources: [
      { title: 'Kubernetes Basics Interactive Tutorial', platform: 'Kubernetes', type: 'Course', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Deploy, scale, update, and debug containerized applications in a cluster.' },
      { title: 'Kubernetes Concepts and Workloads', platform: 'Kubernetes Docs', type: 'Docs', url: 'https://kubernetes.io/docs/concepts/', duration: '6–10 hours', difficulty: 'Advanced', outcome: 'Understand pods, deployments, services, configuration, storage, and security.' }
    ]
  },
  {
    skill: 'CI/CD Pipelines', aliases: ['CI/CD', 'CI/CD Workflows', 'CI/CD Workflows', 'GitHub Actions', 'Continuous Integration'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer', 'QA / Automation Engineer', 'Software Engineer'], sources: [
      { title: 'Automate Builds with GitHub Actions', platform: 'GitHub Docs', type: 'Docs', url: 'https://docs.github.com/en/actions/writing-workflows/quickstart', duration: '3–5 hours', difficulty: 'Intermediate', outcome: 'Create workflows for tests, builds, artifacts, secrets, and deployment gates.' },
      { title: 'GitHub Actions Guided Projects', platform: 'GitHub Skills', type: 'Course', url: 'https://github.com/skills/hello-github-actions', duration: '2–4 hours', difficulty: 'Beginner', outcome: 'Complete a hands-on workflow, trigger it, inspect results, and improve it.' }
    ]
  },
  {
    skill: 'AWS Cloud', aliases: ['AWS', 'Cloud / AWS', 'Cloud Computing', 'Azure / Cloud'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer', 'AI / Machine Learning Engineer', 'Software Engineer'], sources: [
      { title: 'AWS Cloud Practitioner Learning Plan', platform: 'AWS Skill Builder', type: 'Course', url: 'https://skillbuilder.aws/', duration: '10–16 hours', difficulty: 'Beginner', outcome: 'Learn cloud concepts, identity, compute, storage, networking, and cost basics.' },
      { title: 'Build on AWS with Guided Tutorials', platform: 'AWS Getting Started', type: 'Docs', url: 'https://aws.amazon.com/getting-started/', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Deploy a small service using compute, storage, databases, and monitoring.' }
    ]
  },
  {
    skill: 'Microsoft Azure', aliases: ['Azure', 'Cloud / Azure', 'Azure Cloud'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer', 'Software Engineer'], sources: [
      { title: 'Azure Fundamentals Learning Path', platform: 'Microsoft Learn', type: 'Course', url: 'https://learn.microsoft.com/en-us/training/paths/azure-fundamentals-describe-cloud-concepts/', duration: '6–10 hours', difficulty: 'Beginner', outcome: 'Learn cloud concepts, Azure services, identity, governance, and pricing.' },
      { title: 'Deploy a Web App to Azure', platform: 'Microsoft Learn', type: 'Course', url: 'https://learn.microsoft.com/en-us/training/paths/create-azure-app-service-web-apps/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Configure and deploy a web application with monitoring and secure settings.' }
    ]
  },
  {
    skill: 'Terraform', aliases: ['Infrastructure as Code', 'IaC'], track: 'DevOps & Cloud', roles: ['DevOps / Cloud Engineer'], sources: [
      { title: 'Terraform Language and Workflows', platform: 'HashiCorp Developer', type: 'Course', url: 'https://developer.hashicorp.com/terraform/tutorials', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Define infrastructure, variables, state, plans, modules, and reusable configuration.' },
      { title: 'Terraform on AWS Guided Lab', platform: 'HashiCorp Developer', type: 'Docs', url: 'https://developer.hashicorp.com/terraform/tutorials/aws-get-started', duration: '4–6 hours', difficulty: 'Advanced', outcome: 'Provision and update a cloud environment with reviewed infrastructure plans.' }
    ]
  },
  {
    skill: 'Selenium & Playwright', aliases: ['Selenium', 'Playwright', 'Browser Automation', 'UI Testing'], track: 'Software Testing / QA', roles: ['QA / Automation Engineer', 'Frontend Developer'], sources: [
      { title: 'Playwright End-to-End Testing', platform: 'Playwright', type: 'Docs', url: 'https://playwright.dev/docs/intro', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Write stable browser tests with locators, fixtures, assertions, and traces.' },
      { title: 'Selenium WebDriver Fundamentals', platform: 'Selenium', type: 'Docs', url: 'https://www.selenium.dev/documentation/webdriver/', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Automate browser actions, waits, elements, and cross-browser tests.' }
    ]
  },
  {
    skill: 'Jest & Integration Testing', aliases: ['Jest', 'Integration Testing', 'Unit Testing', 'Testing Library'], track: 'Software Testing / QA', roles: ['QA / Automation Engineer', 'Frontend Developer', 'Backend Developer'], sources: [
      { title: 'Jest Testing Fundamentals', platform: 'Jest Docs', type: 'Docs', url: 'https://jestjs.io/docs/getting-started', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Write assertions, organize suites, mock dependencies, and measure coverage.' },
      { title: 'Test React Interfaces', platform: 'Testing Library', type: 'Docs', url: 'https://testing-library.com/docs/react-testing-library/intro/', duration: '4–6 hours', difficulty: 'Intermediate', outcome: 'Test accessible user behavior across components and integration boundaries.' }
    ]
  },
  {
    skill: 'API Testing', aliases: ['Postman', 'API Test Automation', 'Contract Testing'], track: 'Software Testing / QA', roles: ['QA / Automation Engineer', 'Backend Developer'], sources: [
      { title: 'API Testing with Postman Collections', platform: 'Postman Learning Center', type: 'Course', url: 'https://learning.postman.com/docs/collections/using-collections/', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Test requests, environments, variables, assertions, and reusable collections.' },
      { title: 'Automate API Tests in CI', platform: 'Newman', type: 'Docs', url: 'https://learning.postman.com/docs/collections/using-newman-cli/command-line-integration-with-newman/', duration: '2–4 hours', difficulty: 'Intermediate', outcome: 'Run API checks in command-line pipelines and review test failures.' }
    ]
  },
  {
    skill: 'Network Security', aliases: ['Cybersecurity', 'Network Security', 'Networking', 'TCP/IP'], track: 'Cybersecurity', roles: ['Cybersecurity Engineer', 'DevOps / Cloud Engineer'], sources: [
      { title: 'Networking Fundamentals', platform: 'Cisco Skills for All', type: 'Course', url: 'https://skillsforall.com/course/networking-basics', duration: '8–12 hours', difficulty: 'Beginner', outcome: 'Understand addressing, routing, DNS, common protocols, and network troubleshooting.' },
      { title: 'Network Security Learning Path', platform: 'TryHackMe', type: 'Course', url: 'https://tryhackme.com/path/outline/networksecurity', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Explore traffic analysis, segmentation, common attacks, and defensive controls.' }
    ]
  },
  {
    skill: 'Ethical Hacking & PenTesting', aliases: ['Ethical Hacking', 'PenTesting', 'Penetration Testing', 'Security Testing'], track: 'Cybersecurity', roles: ['Cybersecurity Engineer'], sources: [
      { title: 'Web Security Academy Labs', platform: 'PortSwigger', type: 'Course', url: 'https://portswigger.net/web-security', duration: '10–20 hours', difficulty: 'Intermediate', outcome: 'Practice authorized web security labs and learn how common flaws are found and fixed.' },
      { title: 'Introductory Security Challenges', platform: 'OverTheWire', type: 'Course', url: 'https://overthewire.org/wargames/', duration: '8–14 hours', difficulty: 'Advanced', outcome: 'Build practical command-line and security investigation skills in sandboxed exercises.' }
    ]
  },
  {
    skill: 'OWASP Web Security', aliases: ['OWASP Security', 'Web Security', 'OWASP', 'XSS', 'SQL Injection'], track: 'Cybersecurity', roles: ['Cybersecurity Engineer', 'Backend Developer', 'Full Stack Developer'], sources: [
      { title: 'OWASP Top 10 Web Risks', platform: 'OWASP', type: 'Docs', url: 'https://owasp.org/www-project-top-ten/', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Recognize common application security risks and practical prevention techniques.' },
      { title: 'Hands-on Web Vulnerability Labs', platform: 'PortSwigger Web Security Academy', type: 'Course', url: 'https://portswigger.net/web-security/all-labs', duration: '8–16 hours', difficulty: 'Advanced', outcome: 'Safely practice identifying and remediating injection, access control, and browser flaws.' }
    ]
  },
  {
    skill: 'Cryptography', aliases: ['Cryptography', 'Encryption', 'Public Key Cryptography'], track: 'Cybersecurity', roles: ['Cybersecurity Engineer'], sources: [
      { title: 'Cryptography Foundations', platform: 'CryptoHack', type: 'Course', url: 'https://cryptohack.org/', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Explore encodings, modular arithmetic, symmetric encryption, and public-key ideas.' },
      { title: 'Applied Cryptography Concepts', platform: 'Cloudflare Learning Center', type: 'Article', url: 'https://www.cloudflare.com/learning/ssl/what-is-encryption/', duration: '3–5 hours', difficulty: 'Beginner', outcome: 'Understand encryption, hashing, key exchange, certificates, and safe usage patterns.' }
    ]
  },
  {
    skill: 'SIEM Tools', aliases: ['SIEM', 'Security Monitoring', 'Splunk'], track: 'Cybersecurity', roles: ['Cybersecurity Engineer'], sources: [
      { title: 'Splunk Search and Observability Basics', platform: 'Splunk Education', type: 'Course', url: 'https://www.splunk.com/en_us/training/free-courses/overview.html', duration: '4–8 hours', difficulty: 'Beginner', outcome: 'Search event data, build queries, and recognize useful security dashboards.' },
      { title: 'Detection Engineering Practice', platform: 'Sigma', type: 'Docs', url: 'https://sigmahq.io/docs/', duration: '4–8 hours', difficulty: 'Advanced', outcome: 'Write portable detection rules and understand how events become alerts.' }
    ]
  },
  {
    skill: 'Java & Spring Boot', aliases: ['Java', 'Java Spring Boot', 'Spring Boot', 'Java Backend'], track: 'Backend Development', roles: ['Backend Developer', 'Software Engineer'], sources: [
      { title: 'Java Language and JVM Basics', platform: 'Dev.java', type: 'Docs', url: 'https://dev.java/learn/', duration: '8–12 hours', difficulty: 'Beginner', outcome: 'Learn Java syntax, collections, object design, exceptions, and modern language features.' },
      { title: 'Spring Boot REST Services', platform: 'Spring Guides', type: 'Course', url: 'https://spring.io/guides', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Build tested APIs with Spring Boot, persistence, configuration, and security.' }
    ]
  },
  {
    skill: 'C & C++', aliases: ['C', 'C++', 'C / C++', 'Memory Management'], track: 'Programming & DSA', roles: ['Software Engineer', 'Cybersecurity Engineer'], sources: [
      { title: 'Modern C++ Language Tutorial', platform: 'LearnCpp', type: 'Course', url: 'https://www.learncpp.com/', duration: '12–20 hours', difficulty: 'Beginner', outcome: 'Practice types, functions, classes, templates, memory, and standard library tools.' },
      { title: 'C Programming Practice', platform: 'Beej’s Guide to C', type: 'Docs', url: 'https://beej.us/guide/bgc/', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Understand pointers, memory, compilation, files, and systems programming basics.' }
    ]
  },
  {
    skill: 'Apache Spark & Data Engineering', aliases: ['Spark', 'Data Engineering', 'ETL', 'Big Data', 'Data Pipelines'], track: 'Data Engineering', roles: ['Data Engineering', 'AI / Machine Learning Engineer'], sources: [
      { title: 'Apache Spark Structured Data Processing', platform: 'Apache Spark Docs', type: 'Docs', url: 'https://spark.apache.org/docs/latest/sql-programming-guide.html', duration: '8–12 hours', difficulty: 'Intermediate', outcome: 'Transform datasets, write Spark SQL, and build distributed batch pipelines.' },
      { title: 'dbt Fundamentals for Analytics Engineering', platform: 'dbt Learn', type: 'Course', url: 'https://learn.getdbt.com/', duration: '4–8 hours', difficulty: 'Beginner', outcome: 'Model, test, document, and version-control trustworthy analytics transformations.' }
    ]
  },
  {
    skill: 'Flutter & Mobile Development', aliases: ['Flutter', 'Dart', 'Mobile App Development', 'Cross-Platform Apps'], track: 'Mobile App Development', roles: ['Mobile App Development'], sources: [
      { title: 'Flutter and Dart Foundations', platform: 'Flutter Codelabs', type: 'Course', url: 'https://docs.flutter.dev/codelabs', duration: '8–12 hours', difficulty: 'Beginner', outcome: 'Build mobile layouts, navigation, state, forms, and network-connected screens.' },
      { title: 'Ship a Flutter Application', platform: 'Flutter Docs', type: 'Docs', url: 'https://docs.flutter.dev/deployment', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Prepare app configuration, platform builds, testing, and release workflows.' }
    ]
  },
  {
    skill: 'React Native', aliases: ['Expo', 'Mobile UI', 'React Native Development'], track: 'Mobile App Development', roles: ['Mobile App Development', 'Frontend Developer'], sources: [
      { title: 'React Native Core Components', platform: 'React Native Docs', type: 'Docs', url: 'https://reactnative.dev/docs/getting-started', duration: '6–10 hours', difficulty: 'Beginner', outcome: 'Build native app screens with core components, styling, navigation, and platform APIs.' },
      { title: 'Create an App with Expo', platform: 'Expo', type: 'Course', url: 'https://docs.expo.dev/tutorial/introduction/', duration: '5–8 hours', difficulty: 'Intermediate', outcome: 'Develop, preview, and ship a cross-platform application using Expo tools.' }
    ]
  },
  {
    skill: 'UI/UX & Product Design', aliases: ['UI/UX', 'UX Design', 'Figma', 'Product Development', 'Prototyping'], track: 'UI/UX & Product Development', roles: ['UI/UX & Product Development', 'Frontend Developer'], sources: [
      { title: 'Figma Interface Design Foundations', platform: 'Figma Learn', type: 'Course', url: 'https://help.figma.com/hc/en-us/categories/360002042553-Get-started', duration: '5–8 hours', difficulty: 'Beginner', outcome: 'Create frames, components, prototypes, reusable styles, and handoff-ready designs.' },
      { title: 'Usability Heuristics and Product Evaluation', platform: 'Nielsen Norman Group', type: 'Article', url: 'https://www.nngroup.com/articles/ten-usability-heuristics/', duration: '3–5 hours', difficulty: 'Intermediate', outcome: 'Evaluate flows for clarity, feedback, error prevention, and accessibility.' }
    ]
  },
  {
    skill: 'Blockchain & Web3', aliases: ['Blockchain', 'Web3', 'Solidity', 'Smart Contracts'], track: 'Blockchain & Web3', roles: ['Blockchain & Web3', 'Backend Developer'], sources: [
      { title: 'Ethereum and Smart Contract Fundamentals', platform: 'Ethereum.org', type: 'Docs', url: 'https://ethereum.org/en/developers/docs/', duration: '6–10 hours', difficulty: 'Beginner', outcome: 'Understand accounts, transactions, EVM execution, contracts, and wallet interactions.' },
      { title: 'Solidity by Building Smart Contracts', platform: 'CryptoZombies', type: 'Course', url: 'https://cryptozombies.io/', duration: '6–10 hours', difficulty: 'Intermediate', outcome: 'Write Solidity contracts and learn safe patterns through an interactive project.' }
    ]
  },
  {
    skill: 'Technical Communication', aliases: ['Communication', 'Technical Writing', 'Documentation', 'Presentation Skills'], track: 'Software Testing / QA', roles: ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Data Scientist', 'AI / Machine Learning Engineer', 'DevOps / Cloud Engineer', 'QA / Automation Engineer', 'Cybersecurity Engineer'], sources: [
      { title: 'Technical Writing for Developers', platform: 'Google Season of Docs', type: 'Docs', url: 'https://developers.google.com/tech-writing', duration: '4–6 hours', difficulty: 'Beginner', outcome: 'Write clear procedures, explanations, examples, and reference documentation.' },
      { title: 'Explain Technical Work Clearly', platform: 'Toastmasters Resources', type: 'Video', url: 'https://www.toastmasters.org/resources/public-speaking-tips', duration: '3–5 hours', difficulty: 'Intermediate', outcome: 'Structure concise talks, adapt to audiences, and communicate project decisions.' }
    ]
  }
];

export const LEARNING_MODULE_RESOURCES = MODULES.flatMap((entry, entryIndex) => entry.sources.map((source, sourceIndex) => ({
  id: `skill-module-${entryIndex + 1}-${sourceIndex + 1}`,
  title: source.title,
  platform: source.platform,
  type: source.type,
  url: source.url,
  duration: source.duration,
  difficulty: source.difficulty,
  imageUrl: '',
  roadmapSkill: entry.skill,
  targetRole: entry.track,
  targetRoles: entry.roles,
  skills: [entry.skill, ...entry.aliases],
  moduleLabel: sourceIndex === 0 ? 'Learn the concepts' : 'Practice and apply',
  learningOutcome: source.outcome
})));

export const LEARNING_SKILL_COUNT = MODULES.length;
