---
order: 4
title: Predicting how organs take shape
question: Can we predict an organ’s shape from its cells?
description: We combine graph neural networks with live 3D imaging of whole salivary glands at single-cell resolution to predict where and when branches will form.
movie: budding
seconds: 5
caption: Watch a cleft deepen between two emerging buds in an embryonic salivary gland.
credit: Wang et al. (2021)
source_paper: wang-2021
reading: [tauber-2026, wang-2021, morales-2024]
---

We are building graph neural networks (GNNs) to predict where and when new branches are most likely to form. The challenge is to make those predictions for a gland the model has never seen, even after we change how its cells interact.

Developing salivary glands are ideal for this work. We can image an entire living gland in 3D at single-cell resolution. A single movie captures both the changing neighborhoods of thousands of cells and the branches they build together.

We represent the gland as a graph, with each cell linked to its neighbors. Ultimately, we want to use the rules a GNN learns from these interactions to steer branching in a living gland and build tissues with a shape we choose.
